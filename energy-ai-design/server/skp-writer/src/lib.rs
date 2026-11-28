use skpwright::{Model,Mesh,MeshEdge,MeshFace,GeometryRun,Release,WriteEnv};
use serde_json::Value;
thread_local! { static OUTPUT: std::cell::RefCell<Vec<u8>> = const { std::cell::RefCell::new(Vec::new()) }; }
pub fn convert(bytes:&[u8])->Result<Vec<u8>,String>{
 let data:Value=serde_json::from_slice(bytes).map_err(|e|e.to_string())?;
 let mut mesh=Mesh::default();
 let point=|p:&Value|->Result<[f64;3],String>{let a=p.as_array().ok_or("point")?;if a.len()!=3{return Err("point dimension".into())}let mut q=[0.;3];for i in 0..3{q[i]=a[i].as_f64().ok_or("coordinate")?;if !q[i].is_finite()||q[i].abs()>100000.{return Err("coordinate range".into())}}Ok(q)};
 let lines=data["lines"].as_array().ok_or("lines")?;if lines.len()>100000{return Err("too many lines".into())}
 for l in lines{let a=point(&l["a"])?;let b=point(&l["b"])?;if a==b{continue}let n=mesh.vertices.len() as u32;mesh.vertices.extend([a,b]);mesh.edges.push(MeshEdge{v0:n,v1:n+1,..Default::default()});}
 for face in data["faces"].as_array().ok_or("faces")?{let a=face.as_array().ok_or("face")?;if a.len()<3{return Err("face requires at least three points".into())}let pts=a.iter().map(&point).collect::<Result<Vec<_>,_>>()?;let n=mesh.vertices.len() as u32;let u=std::array::from_fn::<_,3,_>(|i|pts[1][i]-pts[0][i]);let v=std::array::from_fn::<_,3,_>(|i|pts[2][i]-pts[0][i]);let normal=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];let norm=normal.iter().map(|x|x*x).sum::<f64>().sqrt();if norm<1e-10{continue}let count=pts.len() as u32;mesh.vertices.extend(pts);for i in 0..count{mesh.edges.push(MeshEdge{v0:n+i,v1:n+(i+1)%count,..Default::default()});}mesh.faces.push(MeshFace{outer:(n..n+count).collect(),normal:normal.map(|x|x/norm),..Default::default()});}
 let mut model=Model::default();model.geometry.push(GeometryRun{mesh,..Default::default()});
 let (out,_)=model.to_release_with(Release::R2017,WriteEnv{unix_time:1_795_824_000,seed:42}).map_err(|e|e.to_string())?;
 let read=Model::parse(&out).map_err(|e|e.to_string())?;if read.geometry.iter().map(|g|g.mesh.edges.len()).sum::<usize>()<lines.len(){return Err("SKP read-back edge mismatch".into())}Ok(out)
}
#[no_mangle] pub extern "C" fn alloc(len:usize)->*mut u8{let mut b=vec![0u8;len];let p=b.as_mut_ptr();std::mem::forget(b);p}
#[no_mangle] pub unsafe extern "C" fn dealloc(ptr:*mut u8,len:usize){drop(Vec::from_raw_parts(ptr,len,len));}
#[no_mangle] pub unsafe extern "C" fn generate(ptr:*const u8,len:usize)->i32{match convert(std::slice::from_raw_parts(ptr,len)){Ok(b)=>{OUTPUT.with(|out| *out.borrow_mut()=b);0},Err(e)=>{OUTPUT.with(|out| *out.borrow_mut()=e.into_bytes());1}}}
#[no_mangle] pub unsafe extern "C" fn output_ptr()->*const u8{OUTPUT.with(|out|out.borrow().as_ptr())}
#[no_mangle] pub unsafe extern "C" fn output_len()->usize{OUTPUT.with(|out|out.borrow().len())}
#[cfg(test)]mod tests{use super::*;#[test]fn actual_skp_roundtrip(){let b=convert(br#"{"lines":[{"a":[0,0,0],"b":[1,0,0]}],"faces":[[[0,0,1],[1,0,1],[1,1,1],[0,1,1]]]}"#).unwrap();let m=Model::parse(&b).unwrap();assert_eq!(m.geometry.iter().map(|g|g.mesh.faces.len()).sum::<usize>(),1);}}
#[no_mangle] pub unsafe extern "C" fn read_model(ptr:*const u8,len:usize)->i32{
 let result=(||->Result<Vec<u8>,String>{let m=Model::parse(std::slice::from_raw_parts(ptr,len)).map_err(|e|e.to_string())?;let mut lines=Vec::new();let mut faces=Vec::new();for g in &m.geometry{let mesh=&g.mesh;for e in &mesh.edges{if let (Some(a),Some(b))=(mesh.vertices.get(e.v0 as usize),mesh.vertices.get(e.v1 as usize)){lines.push(serde_json::json!({"a":a,"b":b}));}}for f in &mesh.faces{let p:Vec<_>=f.outer.iter().filter_map(|i|mesh.vertices.get(*i as usize)).collect();faces.push(serde_json::json!(p));}}serde_json::to_vec(&serde_json::json!({"lines":lines,"faces":faces})).map_err(|e|e.to_string())})();match result{Ok(b)=>{OUTPUT.with(|out|*out.borrow_mut()=b);0},Err(e)=>{OUTPUT.with(|out|*out.borrow_mut()=e.into_bytes());1}}
}
