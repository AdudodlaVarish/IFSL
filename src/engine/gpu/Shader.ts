export function program(gl: WebGL2RenderingContext, vertex: string, fragment: string) {
  const result = gl.createProgram()!
  function attach(type: number, source: string) {
    const shader = gl.createShader(type)!
    gl.shaderSource(shader, '#version 300 es\nprecision highp float;\n' + source)
    gl.compileShader(shader)
    gl.attachShader(result, shader)
    gl.deleteShader(shader)
    return shader
  }
  const vs = attach(gl.VERTEX_SHADER, vertex)
  const fs = attach(gl.FRAGMENT_SHADER, fragment)
  gl.linkProgram(result)
  if (!gl.getProgramParameter(result, gl.LINK_STATUS)) {
    const error = [gl.getShaderInfoLog(vs), gl.getShaderInfoLog(fs), gl.getProgramInfoLog(result)]
    gl.deleteProgram(result)
    throw Error(error.join('\n'))
  }
  return result
}
