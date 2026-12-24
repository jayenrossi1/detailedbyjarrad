#version 300 es
precision highp float;
layout(location=0) in vec2 aQ;
uniform mat4 uVP;
uniform vec2 uC;
uniform float uExt;
out vec2 vW;
void main() { vW = uC + aQ * uExt; gl_Position = uVP * vec4(vW, 0., 1.); }
