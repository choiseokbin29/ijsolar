"""Load the pinned system-library closure before importing OCP in Lambda."""
from pathlib import Path
import ctypes
_handles=[]

def prepare():
    folder=Path(__file__).resolve().parent/'native'
    if _handles or not folder.exists():return
    for name in ['libmd.so.0','libbsd.so.0','libXau.so.6','libXdmcp.so.6','libxcb.so.1','libX11.so.6','libGLdispatch.so.0','libGLX.so.0','libGL.so.1','libexpat.so.1']:
        _handles.append(ctypes.CDLL(str(folder/name),mode=ctypes.RTLD_GLOBAL))
