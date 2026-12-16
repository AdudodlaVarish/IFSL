import { program } from '../../engine/gpu/Shader.js'

// One indexed mesh. Height, normals, grid and cross-section stay on the GPU.
export function surface(gl: WebGL2RenderingContext) {
  const shader = program(gl, `
    layout(location=0) in vec2 xy;
    uniform vec4 pose;
    uniform vec2 fit;
    out vec2 uv;
    out vec3 normal;
    out float height;
    void main() {
      uv = xy;
      float x = xy.x, y = xy.y;
      height = sin(x)*cos(y);
      normal = vec3(-pose.z*cos(x)*cos(y),pose.z*sin(x)*sin(y),1.);
      float c = cos(pose.x), s = sin(pose.x);
      float across = x*c+y*s;
      float away = y*c-x*s;
      float z = height*pose.z;
      float up = z*cos(pose.y)+away*sin(pose.y);
      gl_Position = vec4(vec2(across,up)*fit,(away*cos(pose.y)-z*sin(pose.y))*.11,1.);
    }`, `
    in vec2 uv;
    in vec3 normal;
    in float height;
    out vec4 color;
    const float pi = 3.14159265;
    void main() {
      vec2 cell = uv * (24./pi);
      vec2 px = max(fwidth(cell),vec2(.0001));
      vec2 dist = abs(fract(cell+.5)-.5)/px;
      vec2 lines = (1.-smoothstep(vec2(.04),vec2(.95),dist))*(1.-smoothstep(vec2(.32),vec2(.92),px));
      float grid = max(lines.x,lines.y);
      vec2 edge = (24.-abs(cell))/px;
      float rim = 1.-smoothstep(.2,1.6,min(edge.x,edge.y));
      float blend = smoothstep(-2.3,2.5,uv.x+.32*uv.y+.65*height);
      vec3 ink = mix(vec3(.19,.84,1.),vec3(.65,.60,1.),smoothstep(.15,.61,blend));
      ink = mix(ink,vec3(1.,.44,.59),smoothstep(.53,.92,blend));
      float light = abs(dot(normalize(normal),normalize(vec3(-.45,.32,1.))));
      float gain = .35+.38*light+.24*height;
      vec3 base = vec3(.043,.075,.125);
      vec3 fill = mix(base,ink,.045+.21*gain);
      vec3 lit = mix(fill,ink*(.7+.55*gain),max(grid*(.42+.51*gain),rim));
      float slice = abs(cell.y)/px.y;
      lit = mix(lit,vec3(1.,.82,.4),1.-smoothstep(.55,1.65,slice));
      color = vec4(lit,1.);
    }`)
  const vao = gl.createVertexArray()
  gl.bindVertexArray(vao)
  const n = 120
  const points = new Float32Array(2*(n+1)**2)
  const indices = new Uint16Array(6*n*n)
  let k = 0
  for (let j=0; j<=n; j++) for (let i=0; i<=n; i++) {
    const a = j*(n+1)+i
    points[2*a] = (2*i/n-1)*Math.PI
    points[2*a+1] = (2*j/n-1)*Math.PI
    if (i<n && j<n) {
      indices[k++]=a
      indices[k++]=a+1
      indices[k++]=a+n+1
      indices[k++]=a+1
      indices[k++]=a+n+2
      indices[k++]=a+n+1
    }
  }
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER,points,gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0)
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer())
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW)
  const pose = gl.getUniformLocation(shader,'pose')
  const fit = gl.getUniformLocation(shader,'fit')
  return (yaw:number,pitch:number,a:number,zoom:number) => {
    const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight
    const scale = Math.min(w/9.45,h/7.55)*zoom
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    gl.enable(gl.DEPTH_TEST)
    gl.useProgram(shader)
    gl.bindVertexArray(vao)
    gl.uniform4f(pose,yaw,pitch,a,0)
    gl.uniform2f(fit,2*scale/w,2*scale/h)
    gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0)
  }
}

