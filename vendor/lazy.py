"""Three small changes to three.js r149, made while the game is put together. The file in this folder stays as it came.

1. Shaders link in the background: the list of uniforms is asked for when it is first needed, not right after the program was made (later versions of three do the same).
2. renderer.vpSkip = true: a thing whose shader is not ready yet is left out of the picture instead of stopping the game until it is.
3. renderer.vpReady(program) says whether it is.
"""


def lazy(s):
    def r(a, b, n=1):
        nonlocal s
        assert s.count(a) == n, (s.count(a), a)
        s = s.replace(a, b)
    r('const d=h.getUniforms(),m=rs.seqWithValue(d.seq,u);return n.currentProgram=h,n.uniformsList=m,h', 'return n.currentProgram=h,n.uniformsList=null,h')
    r('rs.upload(_t,_.uniformsList,R,Q)', 'rs.upload(_t,_.uniformsList||(_.uniformsList=rs.seqWithValue(b.getUniforms().seq,_.uniforms)),R,Q)', 2)
    r('!0===M&&(b=Ut(n,e,r));let S=!1', '!0===M&&(b=Ut(n,e,r));if(g.vpSkip&&!0!==b.vpOk){if(!g.vpReady(b.program))return null;b.vpOk=!0}let S=!1')
    r('}(t,e,i,n,r);J.setMaterial(n,a);', '}(t,e,i,n,r);if(null===o)return;J.setMaterial(n,a);')
    r('this.renderBufferDirect=function(t,e,i,n,r,s){', 'this.vpSkip=!1;const vpX=_t.getExtension("KHR_parallel_shader_compile");this.vpReady=function(t){return!vpX||!1!==_t.getProgramParameter(t,37297)};this.renderBufferDirect=function(t,e,i,n,r,s){')
    return s
