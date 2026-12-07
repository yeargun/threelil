function du(a,b){let c=0,d={};for(;c<a.length;++c)d[a[c]]=b[c];return d}function eu(a,b){a=a.split("|");let c=0,d={};for(;c<a.length;++c)d[a[c]]=b[c];return d}function fu(a,b){a=a.split("|");b=b.split("~");let c=0,d={};for(;c<a.length;++c)d[a[c]]=b[c];return d}let a,b=(a,b,c)=>{Object.defineProperty(a,b,{value:c,writable:!0,configurable:!0})},c=(a,b,c,d)=>{Object.defineProperty(a,b,{get:c,set:d,configurable:!0})},d=(a,b,c)=>{Object.defineProperty(a,b,{value:c})},e=(a,c,d)=>{Object.defineProperty(d,"name",{value:c,configurable:!0});b(a,c,d)},f=(a,b,d)=>{Object.defineProperty(d,"name",{value:"get "+b,configurable:!0});c(a,b,d,void 0)},g=()=>Symbol.iterator,h=a=>{for(let b=a.length-1;b>=0;--b)if(a[b]>=65535)return!0;return!1},i=(a,b)=>new (({Int8Array,Uint8Array,Uint8ClampedArray,Int16Array,Uint16Array,Int32Array,Uint32Array,Float32Array,Float64Array})[a])(b),j=a=>ArrayBuffer.isView(a)&&!(a instanceof DataView),k=a=>document.createElementNS("http://www.w3.org/1999/xhtml",a),createCanvasElement=function(){let a=k("canvas");a.style.display="block";return a},setConsoleFunction=function(a){n=a},getConsoleFunction=function(){return n},log=function(...a){let d=Array.isArray(a)?a:[a],c="THREE."+d.shift();if(n)n("log",c,...d);else console.log(c,...d)},l=a=>{let b=a[0];if(typeof b=="string"&&b.startsWith("TSL:")){let b=a[1];if(b&&b.isStackTrace)a[0]=a[0]+" "+b.getLocation();else a[1]="Stack trace not available. Enable \"THREE.Node.captureStackTrace\" to capture stack traces."}return a},warn=function(...a){let c=l(Array.isArray(a)?a:[a]),d="THREE."+c.shift();if(n)n("warn",d,...c);else{let a=c[0];if(a&&a.isStackTrace)console.warn(a.getError(d));else console.warn(d,...c)}},error=function(...a){let c=l(Array.isArray(a)?a:[a]),d="THREE."+c.shift();if(n)n("error",d,...c);else{let a=c[0];if(a&&a.isStackTrace)console.error(a.getError(d));else console.error(d,...c)}},warnOnce=function(...a){let b=a.join(" ");if(b in m)return;m[b]=!0;warn(...a)},o=function(){if(L.length==0){for(let a=0;a<256;++a)L.push((a<16?"0":"")+a.toString(16))}let a=Math.random()*4294967295|0,b=Math.random()*4294967295|0,c=Math.random()*4294967295|0,d=Math.random()*4294967295|0;return(L[a&255]+L[a>>8&255]+L[a>>16&255]+L[a>>24&255]+"-"+L[b&255]+L[b>>8&255]+"-"+L[b>>16&15|64]+L[b>>24&255]+"-"+L[c&63|128]+L[c>>8&255]+"-"+L[c>>16&255]+L[c>>24&255]+L[d&255]+L[d>>8&255]+L[d>>16&255]+L[d>>24&255]).toLowerCase()},p=function(a,b,c){return Math.max(b,Math.min(c,a))},q=function(a,b){return(a%b+b)%b},t=function(a,b,c){return(1-c)*a+c*b},I=a=>{let b=a.constructor;if(b===Uint32Array)return 4294967295;if(b===Uint16Array)return 65535;if(b===Uint8Array||b===Uint8ClampedArray)return 255;if(b===Int32Array)return 2147483647;if(b===Int16Array)return 32767;if(b===Int8Array)return 127},J=function(a,b){if(b.constructor===Float32Array)return a;let c=I(b);if(c===void 0)throw new Error("THREE.MathUtils: Invalid component type.");return Math.max(a/c,-1)},K=function(a,b){if(b.constructor===Float32Array)return a;let c=I(b);if(c===void 0)throw new Error("THREE.MathUtils: Invalid component type.");return Math.round(a*c)},S=class Vector2{constructor(a=0,b=0){this.x=a;this.y=b}set(a,b){this.x=a;this.y=b;return this}setScalar(a){this.x=a;this.y=a;return this}setX(a){this.x=a;return this}setY(a){this.y=a;return this}setComponent(a,b){if(a===0)this.x=b;else if(a===1)this.y=b;else throw new Error("THREE.Vector2: index is out of range: "+a);return this}getComponent(a){if(a===0)return this.x;if(a===1)return this.y;throw new Error("THREE.Vector2: index is out of range: "+a)}clone(){return new this.constructor(this.x,this.y)}copy(a){this.x=a.x;this.y=a.y;return this}add(a){this.x=this.x+a.x;this.y=this.y+a.y;return this}addScalar(a){this.x=this.x+a;this.y=this.y+a;return this}addVectors(a,b){this.x=a.x+b.x;this.y=a.y+b.y;return this}addScaledVector(a,b){this.x=this.x+a.x*b;this.y=this.y+a.y*b;return this}sub(a){this.x=this.x-a.x;this.y=this.y-a.y;return this}subScalar(a){this.x=this.x-a;this.y=this.y-a;return this}subVectors(a,b){this.x=a.x-b.x;this.y=a.y-b.y;return this}multiply(a){this.x=this.x*a.x;this.y=this.y*a.y;return this}multiplyScalar(a){this.x=this.x*a;this.y=this.y*a;return this}divide(a){this.x=this.x/a.x;this.y=this.y/a.y;return this}divideScalar(a){return this.multiplyScalar(1/a)}applyMatrix3(a){let c=this.x,d=this.y,b=a.elements;this.x=b[0]*c+b[3]*d+b[6];this.y=b[1]*c+b[4]*d+b[7];return this}min(a){this.x=Math.min(this.x,a.x);this.y=Math.min(this.y,a.y);return this}max(a){this.x=Math.max(this.x,a.x);this.y=Math.max(this.y,a.y);return this}clamp(a,b){this.x=p(this.x,a.x,b.x);this.y=p(this.y,a.y,b.y);return this}clampScalar(a,b){this.x=p(this.x,a,b);this.y=p(this.y,a,b);return this}clampLength(a,b){let e,c=this.length(),d=this.divideScalar(T(c));return(e=p(c,a,b),d).multiplyScalar(e)}floor(){this.x=Math.floor(this.x);this.y=Math.floor(this.y);return this}ceil(){this.x=Math.ceil(this.x);this.y=Math.ceil(this.y);return this}round(){this.x=Math.round(this.x);this.y=Math.round(this.y);return this}roundToZero(){this.x=Math.trunc(this.x);this.y=Math.trunc(this.y);return this}negate(){this.x=-this.x;this.y=-this.y;return this}dot(a){return this.x*a.x+this.y*a.y}cross(a){return this.x*a.y-this.y*a.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(T(this.length()))}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(a){let c,b=Math.sqrt(this.lengthSq()*a.lengthSq());return b==0?Math.PI/2:(c=this.dot(a)/b,Math.acos(p(c,-1,1)))}distanceTo(a){return Math.sqrt(this.distanceToSquared(a))}distanceToSquared(a){let b=this.x-a.x,c=this.y-a.y;return b*b+c*c}manhattanDistanceTo(a){return Math.abs(this.x-a.x)+Math.abs(this.y-a.y)}setLength(a){return this.normalize().multiplyScalar(a)}lerp(a,b){this.x=this.x+(a.x-this.x)*b;this.y=this.y+(a.y-this.y)*b;return this}lerpVectors(a,b,c){this.x=a.x+(b.x-a.x)*c;this.y=a.y+(b.y-a.y)*c;return this}equals(a){return a.x==this.x&&a.y==this.y}fromArray(a,b=0){this.x=a[b];this.y=a[b+1];return this}toArray(a=[],b=0){a[b]=this.x;a[b+1]=this.y;return a}fromBufferAttribute(a,b){this.x=a.getX(b);this.y=a.getY(b);return this}rotateAround(a,b){let c=Math.cos(b),d=Math.sin(b),e=this.x-a.x,f=this.y-a.y;this.x=e*c-f*d+a.x;this.y=e*d+f*c+a.y;return this}random(){this.x=Math.random();this.y=Math.random();return this}},T=a=>a==0||a!=a?1:a,U=function*(a){yield a.x;yield a.y},X=a=>a==="XYZ"?0:a==="YXZ"?1:a==="ZXY"?2:a==="ZYX"?3:a==="YZX"?4:a==="XZY"?5:6,Y=class Quaternion{constructor(a=0,b=0,c=0,d=1){this.isQuaternion=!0;this._x=a;this._y=b;this._z=c;this._w=d}set(a,b,c,d){this._x=a;this._y=b;this._z=c;this._w=d;this._onChangeCallback();return this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(a){this._x=a.x;this._y=a.y;this._z=a.z;this._w=a.w;this._onChangeCallback();return this}setFromEuler(a,b=!0){let c=a._x,d=a._y,e=a._z,m=a._order,f=Math.cos(c/2),g=Math.cos(d/2),h=Math.cos(e/2),i=Math.sin(c/2),j=Math.sin(d/2),k=Math.sin(e/2),l=X(m);if(l==0){this._x=i*g*h+f*j*k;this._y=f*j*h-i*g*k;this._z=f*g*k+i*j*h;this._w=f*g*h-i*j*k}else if(l==1){this._x=i*g*h+f*j*k;this._y=f*j*h-i*g*k;this._z=f*g*k-i*j*h;this._w=f*g*h+i*j*k}else if(l==2){this._x=i*g*h-f*j*k;this._y=f*j*h+i*g*k;this._z=f*g*k+i*j*h;this._w=f*g*h-i*j*k}else if(l==3){this._x=i*g*h-f*j*k;this._y=f*j*h+i*g*k;this._z=f*g*k-i*j*h;this._w=f*g*h+i*j*k}else if(l==4){this._x=i*g*h+f*j*k;this._y=f*j*h+i*g*k;this._z=f*g*k-i*j*h;this._w=f*g*h-i*j*k}else if(l==5){this._x=i*g*h-f*j*k;this._y=f*j*h-i*g*k;this._z=f*g*k+i*j*h;this._w=f*g*h+i*j*k}else warn("Quaternion: .setFromEuler() encountered an unknown order: "+m);if(b===!0)this._onChangeCallback();return this}setFromAxisAngle(a,b){let d=b/2,c=Math.sin(d);this._x=a.x*c;this._y=a.y*c;this._z=a.z*c;this._w=Math.cos(d);this._onChangeCallback();return this}setFromRotationMatrix(a){let k=a.elements,b=k[0],c=k[4],d=k[8],e=k[1],f=k[5],g=k[9],h=k[2],i=k[6],j=k[10],l=b+f+j;if(l>0){let a=.5/Math.sqrt(l+1);this._w=.25/a;this._x=(i-g)*a;this._y=(d-h)*a;this._z=(e-c)*a}else if(b>f&&b>j){let a=2*Math.sqrt(1+b-f-j);this._w=(i-g)/a;this._x=.25*a;this._y=(c+e)/a;this._z=(d+h)/a}else if(f>j){let a=2*Math.sqrt(1+f-b-j);this._w=(d-h)/a;this._x=(c+e)/a;this._y=.25*a;this._z=(g+i)/a}else{let a=2*Math.sqrt(1+j-b-f);this._w=(e-c)/a;this._x=(d+h)/a;this._y=(g+i)/a;this._z=.25*a}this._onChangeCallback();return this}setFromUnitVectors(a,b){let c=a.x,d=a.y,e=a.z,f=b.x,g=b.y,h=b.z,i=c*f+d*g+e*h+1;if(i<1e-8){i=0;if(Math.abs(c)>Math.abs(e)){this._x=-d;this._y=c;this._z=0}else{this._x=0;this._y=-e;this._z=d}}else{this._x=d*h-e*g;this._y=e*f-c*h;this._z=c*g-d*f}this._w=i;return this.normalize()}angleTo(a){return 2*Math.acos(Math.abs(p(this.dot(a),-1,1)))}rotateTowards(a,b){let c=this.angleTo(a);return c==0?this:(this.slerp(a,Math.min(1,b/c)),this)}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){this._x=this._x*-1;this._y=this._y*-1;this._z=this._z*-1;this._onChangeCallback();return this}dot(a){return this._x*a._x+this._y*a._y+this._z*a._z+this._w*a._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let a=Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w);if(a==0){this._x=0;this._y=0;this._z=0;this._w=1}else{a=1/a;this._x=this._x*a;this._y=this._y*a;this._z=this._z*a;this._w=this._w*a}this._onChangeCallback();return this}multiply(a){return this.multiplyQuaternions(this,a)}premultiply(a){return this.multiplyQuaternions(a,this)}multiplyQuaternions(a,b){let c=a._x,d=a._y,e=a._z,f=a._w,g=b._x,h=b._y,i=b._z,j=b._w;this._x=c*j+f*g+d*i-e*h;this._y=d*j+f*h+e*g-c*i;this._z=e*j+f*i+c*h-d*g;this._w=f*j-c*g-d*h-e*i;this._onChangeCallback();return this}slerp(a,b){let c=a._x,d=a._y,e=a._z,f=a._w,g=this.dot(a);if(g<0){c=-c;d=-d;e=-e;f=-f;g=-g}let h=1-b,i=b;if(g<.9995){let a=Math.acos(g),b=Math.sin(a);h=Math.sin(h*a)/b;i=Math.sin(i*a)/b;this._x=this._x*h+c*i;this._y=this._y*h+d*i;this._z=this._z*h+e*i;this._w=this._w*h+f*i;this._onChangeCallback()}else{this._x=this._x*h+c*i;this._y=this._y*h+d*i;this._z=this._z*h+e*i;this._w=this._w*h+f*i;this.normalize()}return this}slerpQuaternions(a,b,c){return this.copy(a).slerp(b,c)}random(){let d=2*Math.PI*Math.random(),e=2*Math.PI*Math.random(),a=Math.random(),b=Math.sqrt(1-a),c=Math.sqrt(a);return this.set(b*Math.sin(d),b*Math.cos(d),c*Math.sin(e),c*Math.cos(e))}equals(a){return a._x==this._x&&a._y==this._y&&a._z==this._z&&a._w==this._w}fromArray(a,b=0){this._x=a[b];this._y=a[b+1];this._z=a[b+2];this._w=a[b+3];this._onChangeCallback();return this}toArray(a=[],b=0){a[b]=this._x;a[b+1]=this._y;a[b+2]=this._z;a[b+3]=this._w;return a}fromBufferAttribute(a,b){this._x=a.getX(b);this._y=a.getY(b);this._z=a.getZ(b);this._w=a.getW(b);this._onChangeCallback();return this}toJSON(){return this.toArray()}_onChange(a){this._onChangeCallback=a;return this}},Z=function(a,b,c,d,e,f,g){let h=c[d],i=c[d+1],j=c[d+2],k=c[d+3],l=e[f],m=e[f+1],n=e[f+2],o=e[f+3];if(k!=o||h!=l||i!=m||j!=n){let a=h*l+i*m+j*n+k*o;if(a<0){l=-l;m=-m;n=-n;o=-o;a=-a}let b=1-g,c=g;if(a<.9995){let d=Math.acos(a),e=Math.sin(d);b=Math.sin(b*d)/e;c=Math.sin(c*d)/e;h=h*b+l*c;i=i*b+m*c;j=j*b+n*c;k=k*b+o*c}else{h=h*b+l*c;i=i*b+m*c;j=j*b+n*c;k=k*b+o*c;let a=1/Math.sqrt(h*h+i*i+j*j+k*k);h=h*a;i=i*a;j=j*a;k=k*a}}a[b]=h;a[b+1]=i;a[b+2]=j;a[b+3]=k},_=function*(a){yield a._x;yield a._y;yield a._z;yield a._w},da=class Matrix3{constructor(a,b,c,d,e,f,g,h,i){this.elements=[1,0,0,0,1,0,0,0,1];if(a!==void 0)this.set(a,b,c,d,e,f,g,h,i)}set(a,b,c,d,e,f,g,h,i){let j=this.elements;j[0]=a;j[1]=d;j[2]=g;j[3]=b;j[4]=e;j[5]=h;j[6]=c;j[7]=f;j[8]=i;return this}identity(){this.set(1,0,0,0,1,0,0,0,1);return this}copy(a){let b=this.elements,c=a.elements;b[0]=c[0];b[1]=c[1];b[2]=c[2];b[3]=c[3];b[4]=c[4];b[5]=c[5];b[6]=c[6];b[7]=c[7];b[8]=c[8];return this}extractBasis(a,b,c){a.setFromMatrix3Column(this,0);b.setFromMatrix3Column(this,1);c.setFromMatrix3Column(this,2);return this}setFromMatrix4(a){let b=a.elements;this.set(b[0],b[4],b[8],b[1],b[5],b[9],b[2],b[6],b[10]);return this}multiply(a){return this.multiplyMatrices(this,a)}premultiply(a){return this.multiplyMatrices(a,this)}multiplyMatrices(a,b){let c=a.elements,d=b.elements,e=this.elements,f=c[0],g=c[3],h=c[6],i=c[1],j=c[4],k=c[7],l=c[2],m=c[5],n=c[8],o=d[0],p=d[3],q=d[6],r=d[1],s=d[4],t=d[7],u=d[2],v=d[5],w=d[8];e[0]=f*o+g*r+h*u;e[3]=f*p+g*s+h*v;e[6]=f*q+g*t+h*w;e[1]=i*o+j*r+k*u;e[4]=i*p+j*s+k*v;e[7]=i*q+j*t+k*w;e[2]=l*o+m*r+n*u;e[5]=l*p+m*s+n*v;e[8]=l*q+m*t+n*w;return this}multiplyScalar(a){let b=this.elements;b[0]=b[0]*a;b[3]=b[3]*a;b[6]=b[6]*a;b[1]=b[1]*a;b[4]=b[4]*a;b[7]=b[7]*a;b[2]=b[2]*a;b[5]=b[5]*a;b[8]=b[8]*a;return this}determinant(){let a=this.elements,b=a[0],c=a[1],d=a[2],e=a[3],f=a[4],g=a[5],h=a[6],i=a[7],j=a[8];return b*f*j-b*g*i-c*e*j+c*g*h+d*e*i-d*f*h}invert(){let o,a=this.elements,b=a[0],c=a[1],d=a[2],e=a[3],f=a[4],g=a[5],h=a[6],i=a[7],j=a[8],k=j*f-g*i,l=g*h-j*e,m=i*e-f*h,n=b*k+c*l+d*m;return n==0?this.set(0,0,0,0,0,0,0,0,0):(o=1/n,a[0]=k*o,a[1]=(d*i-j*c)*o,a[2]=(g*c-d*f)*o,a[3]=l*o,a[4]=(j*b-d*h)*o,a[5]=(d*e-g*b)*o,a[6]=m*o,a[7]=(c*h-i*b)*o,a[8]=(f*b-c*e)*o,this)}transpose(){let b=this.elements,a=b[1];b[1]=b[3];b[3]=a;a=b[2];b[2]=b[6];b[6]=a;a=b[5];b[5]=b[7];b[7]=a;return this}getNormalMatrix(a){let q,b=a.elements,c=this.elements,d=b[0],e=b[1],f=b[2],g=b[4],h=b[5],i=b[6],j=b[8],k=b[9],l=b[10],m=l*h-i*k,n=i*j-l*g,o=k*g-h*j,p=d*m+e*n+f*o;return p==0?this.set(0,0,0,0,0,0,0,0,0):(q=1/p,c[0]=m*q,c[3]=(f*k-l*e)*q,c[6]=(i*e-f*h)*q,c[1]=n*q,c[4]=(l*d-f*j)*q,c[7]=(f*g-i*d)*q,c[2]=o*q,c[5]=(e*j-k*d)*q,c[8]=(h*d-e*g)*q,this)}transposeIntoArray(a){let b=this.elements;a[0]=b[0];a[1]=b[3];a[2]=b[6];a[3]=b[1];a[4]=b[4];a[5]=b[7];a[6]=b[2];a[7]=b[5];a[8]=b[8];return this}setUvTransform(a,b,c,d,e,f,g){let h=Math.cos(e),i=Math.sin(e);this.set(c*h,c*i,-c*(h*f+i*g)+f+a,-d*i,d*h,-d*(-i*f+h*g)+g+b,0,0,1);return this}scale(a,b){let c;warnOnce("Matrix3: .scale() is deprecated. Use .makeScale() instead.");(c=fa,this).premultiply(c.makeScale(a,b));return this}rotate(a){let b,c;warnOnce("Matrix3: .rotate() is deprecated. Use .makeRotation() instead.");(b=fa,this).premultiply((c=-a,b).makeRotation(c));return this}translate(a,b){let c,d;warnOnce("Matrix3: .translate() is deprecated. Use .makeTranslation() instead.");(c=fa,this).premultiply((d=a,c).makeTranslation(d,b));return this}makeTranslation(a,b){if(a.isVector2)this.set(1,0,a.x,0,1,a.y,0,0,1);else this.set(1,0,a,0,1,b,0,0,1);return this}makeRotation(a){let b=Math.cos(a),c=Math.sin(a);this.set(b,-c,0,c,b,0,0,0,1);return this}makeScale(a,b){this.set(a,0,0,0,b,0,0,0,1);return this}equals(a){let b=this.elements,c=a.elements;for(let a=0;a<9;++a)if(b[a]!=c[a])return!1;return!0}fromArray(a,b=0){let c=this.elements;for(let d=0;d<9;++d)c[d]=a[d+b];return this}toArray(a=[],b=0){let c=this.elements;a[b]=c[0];a[b+1]=c[1];a[b+2]=c[2];a[b+3]=c[3];a[b+4]=c[4];a[b+5]=c[5];a[b+6]=c[6];a[b+7]=c[7];a[b+8]=c[8];return a}clone(){return new this.constructor().fromArray(this.elements)}},ce=()=>new be(void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0),de=a=>{let b=new be(ee,void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0);b.elements=a;return b},be=class Matrix4{constructor(a,b,c,d,e,f,g,h,i,j,k,l,m,n,o,p){if(a===ee)return;this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];if(a!==void 0)this.set(a,b,c,d,e,f,g,h,i,j,k,l,m,n,o,p)}set(a,b,c,d,e,f,g,h,i,j,k,l,m,n,o,p){let q=this.elements;q[0]=a;q[4]=b;q[8]=c;q[12]=d;q[1]=e;q[5]=f;q[9]=g;q[13]=h;q[2]=i;q[6]=j;q[10]=k;q[14]=l;q[3]=m;q[7]=n;q[11]=o;q[15]=p;return this}identity(){this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1);return this}clone(){let b,a=ce();return(b=this.elements,a).fromArray(b)}copy(a){let b=this.elements,c=a.elements;b[0]=c[0];b[1]=c[1];b[2]=c[2];b[3]=c[3];b[4]=c[4];b[5]=c[5];b[6]=c[6];b[7]=c[7];b[8]=c[8];b[9]=c[9];b[10]=c[10];b[11]=c[11];b[12]=c[12];b[13]=c[13];b[14]=c[14];b[15]=c[15];return this}copyPosition(a){let b=this.elements,c=a.elements;b[12]=c[12];b[13]=c[13];b[14]=c[14];return this}setFromMatrix3(a){let b=a.elements;this.set(b[0],b[3],b[6],0,b[1],b[4],b[7],0,b[2],b[5],b[8],0,0,0,0,1);return this}extractBasis(a,b,c){return this.determinantAffine()==0?(a.set(1,0,0),b.set(0,1,0),c.set(0,0,1),this):(a.setFromMatrixColumn(this,0),b.setFromMatrixColumn(this,1),c.setFromMatrixColumn(this,2),this)}makeBasis(a,b,c){this.set(a.x,b.x,c.x,0,a.y,b.y,c.y,0,a.z,b.z,c.z,0,0,0,0,1);return this}extractRotation(a){let b,c,d,e,f;return a.determinantAffine()==0?this.identity():(b=this.elements,c=a.elements,d=1/Math.sqrt(c[0]*c[0]+c[1]*c[1]+c[2]*c[2]),e=1/Math.sqrt(c[4]*c[4]+c[5]*c[5]+c[6]*c[6]),f=1/Math.sqrt(c[8]*c[8]+c[9]*c[9]+c[10]*c[10]),b[0]=c[0]*d,b[1]=c[1]*d,b[2]=c[2]*d,b[3]=0,b[4]=c[4]*e,b[5]=c[5]*e,b[6]=c[6]*e,b[7]=0,b[8]=c[8]*f,b[9]=c[9]*f,b[10]=c[10]*f,b[11]=0,b[12]=0,b[13]=0,b[14]=0,b[15]=1,this)}makeRotationFromEuler(a){let l=this.elements,b=a.x,c=a.y,d=a.z,e=Math.cos(b),f=Math.sin(b),g=Math.cos(c),h=Math.sin(c),i=Math.cos(d),j=Math.sin(d),k=X(a.order);if(k==0){let a=e*i,b=e*j,c=f*i,d=f*j;l[0]=g*i;l[4]=-g*j;l[8]=h;l[1]=b+c*h;l[5]=a-d*h;l[9]=-f*g;l[2]=d-a*h;l[6]=c+b*h;l[10]=e*g}else if(k==1){let a=g*i,b=g*j,c=h*i,d=h*j;l[0]=a+d*f;l[4]=c*f-b;l[8]=e*h;l[1]=e*j;l[5]=e*i;l[9]=-f;l[2]=b*f-c;l[6]=d+a*f;l[10]=e*g}else if(k==2){let a=g*i,b=g*j,c=h*i,d=h*j;l[0]=a-d*f;l[4]=-e*j;l[8]=c+b*f;l[1]=b+c*f;l[5]=e*i;l[9]=d-a*f;l[2]=-e*h;l[6]=f;l[10]=e*g}else if(k==3){let a=e*i,b=e*j,c=f*i,d=f*j;l[0]=g*i;l[4]=c*h-b;l[8]=a*h+d;l[1]=g*j;l[5]=d*h+a;l[9]=b*h-c;l[2]=-h;l[6]=f*g;l[10]=e*g}else if(k==4){let a=e*g,b=e*h,c=f*g,d=f*h;l[0]=g*i;l[4]=d-a*j;l[8]=c*j+b;l[1]=j;l[5]=e*i;l[9]=-f*i;l[2]=-h*i;l[6]=b*j+c;l[10]=a-d*j}else if(k==5){let a=e*g,b=e*h,c=f*g,d=f*h;l[0]=g*i;l[4]=-j;l[8]=h*i;l[1]=a*j+d;l[5]=e*i;l[9]=b*j-c;l[2]=c*j-b;l[6]=f*i;l[10]=d*j+a}l[3]=0;l[7]=0;l[11]=0;l[12]=0;l[13]=0;l[14]=0;l[15]=1;return this}makeRotationFromQuaternion(a){return this.compose(he,a,ie)}lookAt(a,b,c){let l=this.elements,m=c.x,n=c.y,o=c.z,d=a.x-b.x,e=a.y-b.y,f=a.z-b.z;if(d*d+e*e+f*f==0)f=1;let g=Math.sqrt(d*d+e*e+f*f),h=1/(g==0||g!=g?1:g);d=d*h;e=e*h;f=f*h;let i=n*f-o*e,j=o*d-m*f,k=m*e-n*d;if(i*i+j*j+k*k==0){if(Math.abs(o)==1)d=d+1e-4;else f=f+1e-4;g=Math.sqrt(d*d+e*e+f*f);h=1/(g==0||g!=g?1:g);d=d*h;e=e*h;f=f*h;i=n*f-o*e;j=o*d-m*f;k=m*e-n*d}g=Math.sqrt(i*i+j*j+k*k);h=1/(g==0||g!=g?1:g);i=i*h;j=j*h;k=k*h;l[0]=i;l[4]=e*k-f*j;l[8]=d;l[1]=j;l[5]=f*i-d*k;l[9]=e;l[2]=k;l[6]=d*j-e*i;l[10]=f;return this}multiply(a){return this.multiplyMatrices(this,a)}premultiply(a){return this.multiplyMatrices(a,this)}multiplyMatrices(a,b){let c=a.elements,d=b.elements,e=this.elements,f=c[0],g=c[4],h=c[8],i=c[12],j=c[1],k=c[5],l=c[9],m=c[13],n=c[2],o=c[6],p=c[10],q=c[14],r=c[3],s=c[7],t=c[11],u=c[15],v=d[0],w=d[4],x=d[8],y=d[12],z=d[1],A=d[5],B=d[9],C=d[13],D=d[2],E=d[6],F=d[10],G=d[14],H=d[3],I=d[7],J=d[11],K=d[15];e[0]=f*v+g*z+h*D+i*H;e[4]=f*w+g*A+h*E+i*I;e[8]=f*x+g*B+h*F+i*J;e[12]=f*y+g*C+h*G+i*K;e[1]=j*v+k*z+l*D+m*H;e[5]=j*w+k*A+l*E+m*I;e[9]=j*x+k*B+l*F+m*J;e[13]=j*y+k*C+l*G+m*K;e[2]=n*v+o*z+p*D+q*H;e[6]=n*w+o*A+p*E+q*I;e[10]=n*x+o*B+p*F+q*J;e[14]=n*y+o*C+p*G+q*K;e[3]=r*v+s*z+t*D+u*H;e[7]=r*w+s*A+t*E+u*I;e[11]=r*x+s*B+t*F+u*J;e[15]=r*y+s*C+t*G+u*K;return this}multiplyScalar(a){let b=this.elements;b[0]=b[0]*a;b[4]=b[4]*a;b[8]=b[8]*a;b[12]=b[12]*a;b[1]=b[1]*a;b[5]=b[5]*a;b[9]=b[9]*a;b[13]=b[13]*a;b[2]=b[2]*a;b[6]=b[6]*a;b[10]=b[10]*a;b[14]=b[14]*a;b[3]=b[3]*a;b[7]=b[7]*a;b[11]=b[11]*a;b[15]=b[15]*a;return this}determinant(){let a=this.elements,b=a[0],c=a[4],d=a[8],e=a[12],f=a[1],g=a[5],h=a[9],i=a[13],j=a[2],k=a[6],l=a[10],m=a[14],n=a[3],o=a[7],p=a[11],q=a[15],r=h*m-i*l,s=g*m-i*k,t=g*l-h*k,u=f*m-i*j,v=f*l-h*j,w=f*k-g*j;return b*(o*r-p*s+q*t)-c*(n*r-p*u+q*v)+d*(n*s-o*u+q*w)-e*(n*t-o*v+p*w)}determinantAffine(){let a=this.elements,b=a[0],c=a[4],d=a[8],e=a[1],f=a[5],g=a[9],h=a[2],i=a[6],j=a[10];return b*(f*j-g*i)-c*(e*j-g*h)+d*(e*i-f*h)}transpose(){let b=this.elements,a=b[1];b[1]=b[4];b[4]=a;a=b[2];b[2]=b[8];b[8]=a;a=b[6];b[6]=b[9];b[9]=a;a=b[3];b[3]=b[12];b[12]=a;a=b[7];b[7]=b[13];b[13]=a;a=b[11];b[11]=b[14];b[14]=a;return this}setPosition(a,b,c){let d=this.elements;if(a.isVector3){d[12]=a.x;d[13]=a.y;d[14]=a.z}else{d[12]=a;d[13]=b;d[14]=c}return this}invert(){let E,a=this.elements,b=a[0],c=a[1],d=a[2],e=a[3],f=a[4],g=a[5],h=a[6],i=a[7],j=a[8],k=a[9],l=a[10],m=a[11],n=a[12],o=a[13],p=a[14],q=a[15],r=b*g-c*f,s=b*h-d*f,t=b*i-e*f,u=c*h-d*g,v=c*i-e*g,w=d*i-e*h,x=j*o-k*n,y=j*p-l*n,z=j*q-m*n,A=k*p-l*o,B=k*q-m*o,C=l*q-m*p,D=r*C-s*B+t*A+u*z-v*y+w*x;return D==0?this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0):(E=1/D,a[0]=(g*C-h*B+i*A)*E,a[1]=(d*B-c*C-e*A)*E,a[2]=(o*w-p*v+q*u)*E,a[3]=(l*v-k*w-m*u)*E,a[4]=(h*z-f*C-i*y)*E,a[5]=(b*C-d*z+e*y)*E,a[6]=(p*t-n*w-q*s)*E,a[7]=(j*w-l*t+m*s)*E,a[8]=(f*B-g*z+i*x)*E,a[9]=(c*z-b*B-e*x)*E,a[10]=(n*v-o*t+q*r)*E,a[11]=(k*t-j*v-m*r)*E,a[12]=(g*y-f*A-h*x)*E,a[13]=(b*A-c*y+d*x)*E,a[14]=(o*s-n*u-p*r)*E,a[15]=(j*u-k*s+l*r)*E,this)}scale(a){let b=this.elements,c=a.x,d=a.y,e=a.z;b[0]=b[0]*c;b[4]=b[4]*d;b[8]=b[8]*e;b[1]=b[1]*c;b[5]=b[5]*d;b[9]=b[9]*e;b[2]=b[2]*c;b[6]=b[6]*d;b[10]=b[10]*e;b[3]=b[3]*c;b[7]=b[7]*d;b[11]=b[11]*e;return this}getMaxScaleOnAxis(){let a=this.elements,b=a[0]*a[0]+a[1]*a[1]+a[2]*a[2],c=a[4]*a[4]+a[5]*a[5]+a[6]*a[6],d=a[8]*a[8]+a[9]*a[9]+a[10]*a[10];return Math.sqrt(Math.max(Math.max(b,c),d))}makeTranslation(a,b,c){if(a.isVector3)this.set(1,0,0,a.x,0,1,0,a.y,0,0,1,a.z,0,0,0,1);else this.set(1,0,0,a,0,1,0,b,0,0,1,c,0,0,0,1);return this}makeRotationX(a){let b=Math.cos(a),c=Math.sin(a);this.set(1,0,0,0,0,b,-c,0,0,c,b,0,0,0,0,1);return this}makeRotationY(a){let b=Math.cos(a),c=Math.sin(a);this.set(b,0,c,0,0,1,0,0,-c,0,b,0,0,0,0,1);return this}makeRotationZ(a){let b=Math.cos(a),c=Math.sin(a);this.set(b,-c,0,0,c,b,0,0,0,0,1,0,0,0,0,1);return this}makeRotationAxis(a,b){let c=Math.cos(b),d=Math.sin(b),e=1-c,f=a.x,g=a.y,h=a.z,i=e*f,j=e*g;this.set(i*f+c,i*g-d*h,i*h+d*g,0,i*g+d*h,j*g+c,j*h-d*f,0,i*h-d*g,j*h+d*f,e*h*h+c,0,0,0,0,1);return this}makeScale(a,b,c){this.set(a,0,0,0,0,b,0,0,0,0,c,0,0,0,0,1);return this}makeShear(a,b,c,d,e,f){this.set(1,c,e,0,a,1,f,0,b,d,1,0,0,0,0,1);return this}compose(a,b,c){let d=this.elements,e=b._x,f=b._y,g=b._z,h=b._w,i=e+e,j=f+f,k=g+g,l=e*i,m=e*j,n=e*k,o=f*j,p=f*k,q=g*k,r=h*i,s=h*j,t=h*k,u=c.x,v=c.y,w=c.z;d[0]=(1-(o+q))*u;d[1]=(m+t)*u;d[2]=(n-s)*u;d[3]=0;d[4]=(m-t)*v;d[5]=(1-(l+q))*v;d[6]=(p+r)*v;d[7]=0;d[8]=(n+s)*w;d[9]=(p-r)*w;d[10]=(1-(l+o))*w;d[11]=0;d[12]=a.x;d[13]=a.y;d[14]=a.z;d[15]=1;return this}decompose(a,b,c){let o=this.elements;a.x=o[12];a.y=o[13];a.z=o[14];let d=this.determinantAffine();if(d==0){c.set(1,1,1);b.identity();return this}let f=o[2];if(f===void 0)f=fe.z;let g=o[6];if(g===void 0)g=f;let h=o[10];if(h===void 0)h=g;fe.z=h;let i=f,j=g,k=h,l=Math.sqrt(o[0]*o[0]+o[1]*o[1]+i*i),m=Math.sqrt(o[4]*o[4]+o[5]*o[5]+j*j),n=Math.sqrt(o[8]*o[8]+o[9]*o[9]+k*k);if(d<0)l=-l;ge.copy(this);let q=1/l,r=1/m,s=1/n,t=ge.elements;t[0]=t[0]*q;t[1]=t[1]*q;t[2]=t[2]*q;t[4]=t[4]*r;t[5]=t[5]*r;t[6]=t[6]*r;t[8]=t[8]*s;t[9]=t[9]*s;t[10]=t[10]*s;b.setFromRotationMatrix(ge);c.x=l;c.y=m;c.z=n;return this}makePerspective(a,b,c,d,e,f,g=2e3,h=!1){let k=this.elements,l=2*e/(b-a),m=2*e/(c-d),n=(b+a)/(b-a),o=(c+d)/(c-d),i=0,j=0;if(h){i=e/(f-e);j=f*e/(f-e)}else if(g===2e3){i=-(f+e)/(f-e);j=-2*f*e/(f-e)}else if(g===2001){i=-f/(f-e);j=-f*e/(f-e)}else throw new Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: "+g);k[0]=l;k[4]=0;k[8]=n;k[12]=0;k[1]=0;k[5]=m;k[9]=o;k[13]=0;k[2]=0;k[6]=0;k[10]=i;k[14]=j;k[3]=0;k[7]=0;k[11]=-1;k[15]=0;return this}makeOrthographic(a,b,c,d,e,f,g=2e3,h=!1){let k=this.elements,l=2/(b-a),m=2/(c-d),n=-(b+a)/(b-a),o=-(c+d)/(c-d),i=0,j=0;if(h){i=1/(f-e);j=f/(f-e)}else if(g===2e3){i=-2/(f-e);j=-(f+e)/(f-e)}else if(g===2001){i=-1/(f-e);j=-e/(f-e)}else throw new Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: "+g);k[0]=l;k[4]=0;k[8]=0;k[12]=n;k[1]=0;k[5]=m;k[9]=0;k[13]=o;k[2]=0;k[6]=0;k[10]=i;k[14]=j;k[3]=0;k[7]=0;k[11]=0;k[15]=1;return this}equals(a){let b=this.elements,c=a.elements;for(let a=0;a<16;++a)if(b[a]!=c[a])return!1;return!0}fromArray(a,b=0){let c=this.elements;for(let d=0;d<16;++d)c[d]=a[d+b];return this}toArray(a=[],b=0){let c=this.elements;a[b]=c[0];a[b+1]=c[1];a[b+2]=c[2];a[b+3]=c[3];a[b+4]=c[4];a[b+5]=c[5];a[b+6]=c[6];a[b+7]=c[7];a[b+8]=c[8];a[b+9]=c[9];a[b+10]=c[10];a[b+11]=c[11];a[b+12]=c[12];a[b+13]=c[13];a[b+14]=c[14];a[b+15]=c[15];return a}},je=class Euler{constructor(a=0,b=0,c=0,d){if(d===void 0)d=je.DEFAULT_ORDER;this.isEuler=!0;this._x=a;this._y=b;this._z=c;this._order=d}set(a,b,c,d=void 0){this._x=a;this._y=b;this._z=c;this._order=d===void 0?this._order:d;this._onChangeCallback();return this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(a){this._x=a._x;this._y=a._y;this._z=a._z;this._order=a._order;this._onChangeCallback();return this}setFromRotationMatrix(a,b=void 0,c){let n=b===void 0?this._order:b,o=a.elements,d=o[0],e=o[4],f=o[8],g=o[1],h=o[5],i=o[9],j=o[2],k=o[6],l=o[10],m=X(n);if(m==0){this._y=Math.asin(p(f,-1,1));if(Math.abs(f)<.9999999){this._x=Math.atan2(-i,l);this._z=Math.atan2(-e,d)}else{this._x=Math.atan2(k,h);this._z=0}}else if(m==1){this._x=Math.asin(-p(i,-1,1));if(Math.abs(i)<.9999999){this._y=Math.atan2(f,l);this._z=Math.atan2(g,h)}else{this._y=Math.atan2(-j,d);this._z=0}}else if(m==2){this._x=Math.asin(p(k,-1,1));if(Math.abs(k)<.9999999){this._y=Math.atan2(-j,l);this._z=Math.atan2(-e,h)}else{this._y=0;this._z=Math.atan2(g,d)}}else if(m==3){this._y=Math.asin(-p(j,-1,1));if(Math.abs(j)<.9999999){this._x=Math.atan2(k,l);this._z=Math.atan2(g,d)}else{this._x=0;this._z=Math.atan2(-e,h)}}else if(m==4){this._z=Math.asin(p(g,-1,1));if(Math.abs(g)<.9999999){this._x=Math.atan2(-i,h);this._y=Math.atan2(-j,d)}else{this._x=0;this._y=Math.atan2(f,l)}}else if(m==5){this._z=Math.asin(-p(e,-1,1));if(Math.abs(e)<.9999999){this._x=Math.atan2(k,h);this._y=Math.atan2(f,d)}else{this._x=Math.atan2(-i,l);this._y=0}}else warn("Euler: .setFromRotationMatrix() encountered an unknown order: "+n);this._order=n;if(c===void 0||c===!0)this._onChangeCallback();return this}setFromQuaternion(a,b,c){if(le===null)le=ce();let d=le;d.makeRotationFromQuaternion(a);return this.setFromRotationMatrix(d,b,c)}setFromVector3(a,b=void 0){return this.set(a.x,a.y,a.z,b)}reorder(a){if(me===null)me=new Y;let b=me;b.setFromEuler(this);return this.setFromQuaternion(b,a,void 0)}equals(a){return a._x==this._x&&a._y==this._y&&a._z==this._z&&a._order===this._order}fromArray(a){this._x=a[0];this._y=a[1];this._z=a[2];if(a[3]!==void 0)this._order=a[3];this._onChangeCallback();return this}toArray(a=[],b=0){a[b]=this._x;a[b+1]=this._y;a[b+2]=this._z;a[b+3]=this._order;return a}_onChange(a){this._onChangeCallback=a;return this}},ke=function*(a){yield a._x;yield a._y;yield a._z;yield a._order},qe=()=>{if(ue===null)ue=new Y;return ue},pe=class Vector3{constructor(a=0,b=0,c=0){this.x=a;this.y=b;this.z=c}set(a,b,c){this.x=a;this.y=b;this.z=c===void 0?this.z:c;return this}setScalar(a){this.x=a;this.y=a;this.z=a;return this}setX(a){this.x=a;return this}setY(a){this.y=a;return this}setZ(a){this.z=a;return this}setComponent(a,b){if(a===0)this.x=b;else if(a===1)this.y=b;else if(a===2)this.z=b;else throw new Error("THREE.Vector3: index is out of range: "+a);return this}getComponent(a){if(a===0)return this.x;if(a===1)return this.y;if(a===2)return this.z;throw new Error("THREE.Vector3: index is out of range: "+a)}clone(){return new this.constructor(this.x,this.y,this.z)}copy(a){this.x=a.x;this.y=a.y;this.z=a.z;return this}add(a){this.x=this.x+a.x;this.y=this.y+a.y;this.z=this.z+a.z;return this}addScalar(a){this.x=this.x+a;this.y=this.y+a;this.z=this.z+a;return this}addVectors(a,b){this.x=a.x+b.x;this.y=a.y+b.y;this.z=a.z+b.z;return this}addScaledVector(a,b){this.x=this.x+a.x*b;this.y=this.y+a.y*b;this.z=this.z+a.z*b;return this}sub(a){this.x=this.x-a.x;this.y=this.y-a.y;this.z=this.z-a.z;return this}subScalar(a){this.x=this.x-a;this.y=this.y-a;this.z=this.z-a;return this}subVectors(a,b){this.x=a.x-b.x;this.y=a.y-b.y;this.z=a.z-b.z;return this}multiply(a){this.x=this.x*a.x;this.y=this.y*a.y;this.z=this.z*a.z;return this}multiplyScalar(a){this.x=this.x*a;this.y=this.y*a;this.z=this.z*a;return this}multiplyVectors(a,b){this.x=a.x*b.x;this.y=a.y*b.y;this.z=a.z*b.z;return this}applyEuler(a){let b,c;return this.applyQuaternion((b=qe(),(c=a,b).setFromEuler(c)))}applyAxisAngle(a,b){let c,d;return this.applyQuaternion((c=qe(),(d=a,c).setFromAxisAngle(d,b)))}applyMatrix3(a){let b=this.x,c=this.y,d=this.z,e=a.elements;this.x=e[0]*b+e[3]*c+e[6]*d;this.y=e[1]*b+e[4]*c+e[7]*d;this.z=e[2]*b+e[5]*c+e[8]*d;return this}applyNormalMatrix(a){return this.applyMatrix3(a).normalize()}applyMatrix4(a){let b=this.x,c=this.y,d=this.z,e=a.elements,f=1/(e[3]*b+e[7]*c+e[11]*d+e[15]);this.x=(e[0]*b+e[4]*c+e[8]*d+e[12])*f;this.y=(e[1]*b+e[5]*c+e[9]*d+e[13])*f;this.z=(e[2]*b+e[6]*c+e[10]*d+e[14])*f;return this}applyQuaternion(a){let f=this.x,g=this.y,h=this.z,b=a.x,c=a.y,d=a.z,e=a.w,i=2*(c*h-d*g),j=2*(d*f-b*h),k=2*(b*g-c*f);this.x=f+e*i+c*k-d*j;this.y=g+e*j+d*i-b*k;this.z=h+e*k+b*j-c*i;return this}project(a){this.applyMatrix4(a.matrixWorldInverse);return this.applyMatrix4(a.projectionMatrix)}unproject(a){this.applyMatrix4(a.projectionMatrixInverse);return this.applyMatrix4(a.matrixWorld)}transformDirection(a){let b=this.x,c=this.y,d=this.z,e=a.elements;this.x=e[0]*b+e[4]*c+e[8]*d;this.y=e[1]*b+e[5]*c+e[9]*d;this.z=e[2]*b+e[6]*c+e[10]*d;return this.normalize()}divide(a){this.x=this.x/a.x;this.y=this.y/a.y;this.z=this.z/a.z;return this}divideScalar(a){return this.multiplyScalar(1/a)}min(a){this.x=Math.min(this.x,a.x);this.y=Math.min(this.y,a.y);this.z=Math.min(this.z,a.z);return this}max(a){this.x=Math.max(this.x,a.x);this.y=Math.max(this.y,a.y);this.z=Math.max(this.z,a.z);return this}clamp(a,b){this.x=p(this.x,a.x,b.x);this.y=p(this.y,a.y,b.y);this.z=p(this.z,a.z,b.z);return this}clampScalar(a,b){this.x=p(this.x,a,b);this.y=p(this.y,a,b);this.z=p(this.z,a,b);return this}clampLength(a,b){let e,c=this.length(),d=this.divideScalar(c==0||c!=c?1:c);return(e=p(c,a,b),d).multiplyScalar(e)}floor(){this.x=Math.floor(this.x);this.y=Math.floor(this.y);this.z=Math.floor(this.z);return this}ceil(){this.x=Math.ceil(this.x);this.y=Math.ceil(this.y);this.z=Math.ceil(this.z);return this}round(){this.x=Math.round(this.x);this.y=Math.round(this.y);this.z=Math.round(this.z);return this}roundToZero(){this.x=Math.trunc(this.x);this.y=Math.trunc(this.y);this.z=Math.trunc(this.z);return this}negate(){this.x=-this.x;this.y=-this.y;this.z=-this.z;return this}dot(a){return this.x*a.x+this.y*a.y+this.z*a.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){let a=Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z),b=1/(a==0||a!=a?1:a);this.x=this.x*b;this.y=this.y*b;this.z=this.z*b;return this}setLength(a){return this.normalize().multiplyScalar(a)}lerp(a,b){this.x=this.x+(a.x-this.x)*b;this.y=this.y+(a.y-this.y)*b;this.z=this.z+(a.z-this.z)*b;return this}lerpVectors(a,b,c){this.x=a.x+(b.x-a.x)*c;this.y=a.y+(b.y-a.y)*c;this.z=a.z+(b.z-a.z)*c;return this}cross(a){return this.crossVectors(this,a)}crossVectors(a,b){let c=a.x,d=a.y,e=a.z,f=b.x,g=b.y,h=b.z;this.x=d*h-e*g;this.y=e*f-c*h;this.z=c*g-d*f;return this}projectOnVector(a){let c,d,b=a.lengthSq();return b==0?(this.x=0,this.y=0,this.z=0,this):(c=a.dot(this)/b,d=this.copy(a),d.multiplyScalar(c))}projectOnPlane(a){te.copy(this).projectOnVector(a);return this.sub(te)}reflect(a){let b,c,d;return(b=te,c=b.copy(a),this).sub((d=2*this.dot(a),c).multiplyScalar(d))}angleTo(a){let c,b=Math.sqrt(this.lengthSq()*a.lengthSq());return b==0?Math.PI/2:(c=this.dot(a)/b,Math.acos(p(c,-1,1)))}distanceTo(a){return Math.sqrt(this.distanceToSquared(a))}distanceToSquared(a){let b=this.x-a.x,c=this.y-a.y,d=this.z-a.z;return b*b+c*c+d*d}manhattanDistanceTo(a){return Math.abs(this.x-a.x)+Math.abs(this.y-a.y)+Math.abs(this.z-a.z)}setFromSpherical(a){return this.setFromSphericalCoords(a.radius,a.phi,a.theta)}setFromSphericalCoords(a,b,c){let d=Math.sin(b)*a;this.x=d*Math.sin(c);this.y=Math.cos(b)*a;this.z=d*Math.cos(c);return this}setFromCylindrical(a){return this.setFromCylindricalCoords(a.radius,a.theta,a.y)}setFromCylindricalCoords(a,b,c){this.x=a*Math.sin(b);this.y=c;this.z=a*Math.cos(b);return this}setFromMatrixPosition(a){let b=a.elements;this.x=b[12];this.y=b[13];this.z=b[14];return this}setFromMatrixScale(a){let b=this.setFromMatrixColumn(a,0).length(),c=this.setFromMatrixColumn(a,1).length(),d=this.setFromMatrixColumn(a,2).length();this.x=b;this.y=c;this.z=d;return this}setFromMatrixColumn(a,b){return this.fromArray(a.elements,b*4)}setFromMatrix3Column(a,b){return this.fromArray(a.elements,b*3)}setFromEuler(a){this.x=a._x;this.y=a._y;this.z=a._z;return this}setFromColor(a){this.x=a.r;this.y=a.g;this.z=a.b;return this}equals(a){return a.x==this.x&&a.y==this.y&&a.z==this.z}fromArray(a,b=0){this.x=a[b];this.y=a[b+1];this.z=a[b+2];return this}toArray(a=[],b=0){a[b]=this.x;a[b+1]=this.y;a[b+2]=this.z;return a}fromBufferAttribute(a,b){this.x=a.getX(b);this.y=a.getY(b);this.z=a.getZ(b);return this}random(){this.x=Math.random();this.y=Math.random();this.z=Math.random();return this}randomDirection(){let b=Math.random()*Math.PI*2,c=Math.random()*2-1,a=Math.sqrt(1-c*c);this.x=a*Math.cos(b);this.y=c;this.z=a*Math.sin(b);return this}},se=function*(a){yield a.x;yield a.y;yield a.z},xe=class Vector4{constructor(a=0,b=0,c=0,d=1){this.x=a;this.y=b;this.z=c;this.w=d}set(a,b,c,d){this.x=a;this.y=b;this.z=c;this.w=d;return this}setScalar(a){this.x=a;this.y=a;this.z=a;this.w=a;return this}setX(a){this.x=a;return this}setY(a){this.y=a;return this}setZ(a){this.z=a;return this}setW(a){this.w=a;return this}setComponent(a,b){if(a===0)this.x=b;else if(a===1)this.y=b;else if(a===2)this.z=b;else if(a===3)this.w=b;else throw new Error("THREE.Vector4: index is out of range: "+a);return this}getComponent(a){if(a===0)return this.x;if(a===1)return this.y;if(a===2)return this.z;if(a===3)return this.w;throw new Error("THREE.Vector4: index is out of range: "+a)}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(a){this.x=a.x;this.y=a.y;this.z=a.z;let b=a.w;this.w=b!==void 0?b:1;return this}add(a){this.x=this.x+a.x;this.y=this.y+a.y;this.z=this.z+a.z;this.w=this.w+a.w;return this}addScalar(a){this.x=this.x+a;this.y=this.y+a;this.z=this.z+a;this.w=this.w+a;return this}addVectors(a,b){this.x=a.x+b.x;this.y=a.y+b.y;this.z=a.z+b.z;this.w=a.w+b.w;return this}addScaledVector(a,b){this.x=this.x+a.x*b;this.y=this.y+a.y*b;this.z=this.z+a.z*b;this.w=this.w+a.w*b;return this}sub(a){this.x=this.x-a.x;this.y=this.y-a.y;this.z=this.z-a.z;this.w=this.w-a.w;return this}subScalar(a){this.x=this.x-a;this.y=this.y-a;this.z=this.z-a;this.w=this.w-a;return this}subVectors(a,b){this.x=a.x-b.x;this.y=a.y-b.y;this.z=a.z-b.z;this.w=a.w-b.w;return this}multiply(a){this.x=this.x*a.x;this.y=this.y*a.y;this.z=this.z*a.z;this.w=this.w*a.w;return this}multiplyScalar(a){this.x=this.x*a;this.y=this.y*a;this.z=this.z*a;this.w=this.w*a;return this}applyMatrix4(a){let c=this.x,d=this.y,e=this.z,f=this.w,b=a.elements;this.x=b[0]*c+b[4]*d+b[8]*e+b[12]*f;this.y=b[1]*c+b[5]*d+b[9]*e+b[13]*f;this.z=b[2]*c+b[6]*d+b[10]*e+b[14]*f;this.w=b[3]*c+b[7]*d+b[11]*e+b[15]*f;return this}divide(a){this.x=this.x/a.x;this.y=this.y/a.y;this.z=this.z/a.z;this.w=this.w/a.w;return this}divideScalar(a){return this.multiplyScalar(1/a)}setAxisAngleFromQuaternion(a){let b=a.w;this.w=2*Math.acos(b);let c=Math.sqrt(1-b*b);if(c<1e-4){this.x=1;this.y=0;this.z=0}else{this.x=a.x/c;this.y=a.y/c;this.z=a.z/c}return this}setAxisAngleFromRotationMatrix(a){let b=a.elements,d=b[0],e=b[4],f=b[8],g=b[1],h=b[5],i=b[9],j=b[2],k=b[6],l=b[10];if(Math.abs(e-g)<.01&&Math.abs(f-j)<.01&&Math.abs(i-k)<.01){if(Math.abs(e+g)<.1&&Math.abs(f+j)<.1&&Math.abs(i+k)<.1&&Math.abs(d+h+l-3)<.1){this.x=1;this.y=0;this.z=0;this.w=0;return this}let n=(d+1)/2,o=(h+1)/2,p=(l+1)/2,q=(e+g)/4,r=(f+j)/4,s=(i+k)/4,a=0,b=0,c=0;if(n>o&&n>p){if(n<.01){a=0;b=.707106781;c=.707106781}else{a=Math.sqrt(n);b=q/a;c=r/a}}else if(o>p){if(o<.01){a=.707106781;b=0;c=.707106781}else{b=Math.sqrt(o);a=q/b;c=s/b}}else if(p<.01){a=.707106781;b=.707106781;c=0}else{c=Math.sqrt(p);a=r/c;b=s/c}this.x=a;this.y=b;this.z=c;this.w=Math.PI;return this}let c=Math.sqrt((k-i)*(k-i)+(f-j)*(f-j)+(g-e)*(g-e));if(Math.abs(c)<.001)c=1;this.x=(k-i)/c;this.y=(f-j)/c;this.z=(g-e)/c;this.w=Math.acos((d+h+l-1)/2);return this}setFromMatrixPosition(a){let b=a.elements;this.x=b[12];this.y=b[13];this.z=b[14];this.w=b[15];return this}min(a){this.x=Math.min(this.x,a.x);this.y=Math.min(this.y,a.y);this.z=Math.min(this.z,a.z);this.w=Math.min(this.w,a.w);return this}max(a){this.x=Math.max(this.x,a.x);this.y=Math.max(this.y,a.y);this.z=Math.max(this.z,a.z);this.w=Math.max(this.w,a.w);return this}clamp(a,b){this.x=p(this.x,a.x,b.x);this.y=p(this.y,a.y,b.y);this.z=p(this.z,a.z,b.z);this.w=p(this.w,a.w,b.w);return this}clampScalar(a,b){this.x=p(this.x,a,b);this.y=p(this.y,a,b);this.z=p(this.z,a,b);this.w=p(this.w,a,b);return this}clampLength(a,b){let e,c=this.length(),d=this.divideScalar(ye(c));return(e=p(c,a,b),d).multiplyScalar(e)}floor(){this.x=Math.floor(this.x);this.y=Math.floor(this.y);this.z=Math.floor(this.z);this.w=Math.floor(this.w);return this}ceil(){this.x=Math.ceil(this.x);this.y=Math.ceil(this.y);this.z=Math.ceil(this.z);this.w=Math.ceil(this.w);return this}round(){this.x=Math.round(this.x);this.y=Math.round(this.y);this.z=Math.round(this.z);this.w=Math.round(this.w);return this}roundToZero(){this.x=Math.trunc(this.x);this.y=Math.trunc(this.y);this.z=Math.trunc(this.z);this.w=Math.trunc(this.w);return this}negate(){this.x=-this.x;this.y=-this.y;this.z=-this.z;this.w=-this.w;return this}dot(a){return this.x*a.x+this.y*a.y+this.z*a.z+this.w*a.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(ye(this.length()))}setLength(a){return this.normalize().multiplyScalar(a)}lerp(a,b){this.x=this.x+(a.x-this.x)*b;this.y=this.y+(a.y-this.y)*b;this.z=this.z+(a.z-this.z)*b;this.w=this.w+(a.w-this.w)*b;return this}lerpVectors(a,b,c){this.x=a.x+(b.x-a.x)*c;this.y=a.y+(b.y-a.y)*c;this.z=a.z+(b.z-a.z)*c;this.w=a.w+(b.w-a.w)*c;return this}equals(a){return a.x==this.x&&a.y==this.y&&a.z==this.z&&a.w==this.w}fromArray(a,b=0){this.x=a[b];this.y=a[b+1];this.z=a[b+2];this.w=a[b+3];return this}toArray(a=[],b=0){a[b]=this.x;a[b+1]=this.y;a[b+2]=this.z;a[b+3]=this.w;return a}fromBufferAttribute(a,b){this.x=a.getX(b);this.y=a.getY(b);this.z=a.getZ(b);this.w=a.getW(b);return this}random(){this.x=Math.random();this.y=Math.random();this.z=Math.random();this.w=Math.random();return this}},ye=a=>a==0||a!=a?1:a,ze=function*(a){yield a.x;yield a.y;yield a.z;yield a.w},Ce=class Line3{constructor(a=void 0,b){if(a===void 0)a=new pe;if(b===void 0)b=new pe;this.start=a;this.end=b}set(a,b){this.start.copy(a);this.end.copy(b);return this}copy(a){let c,e,b=this.start;(c=a.start,b).copy(c);let d=this.end;(e=a.end,d).copy(e);return this}getCenter(a){return a.addVectors(this.start,this.end).multiplyScalar(.5)}delta(a){return a.subVectors(this.end,this.start)}distanceSq(){let b,a=this.start;return(b=this.end,a).distanceToSquared(b)}distance(){let b,a=this.start;return(b=this.end,a).distanceTo(b)}at(a,b){let e,d=this.delta(b).multiplyScalar(a);return(e=this.start,d).add(e)}closestPointToPointParameter(a,b){De.subVectors(a,this.start);Ee.subVectors(this.end,this.start);let c=Ee.dot(Ee);if(c==0)return 0;let e=Ee.dot(De)/c;if(b)e=p(e,0,1);return e}closestPointToPoint(a,b,c){let g,d=this.closestPointToPointParameter(a,b),f=this.delta(c).multiplyScalar(d);return(g=this.start,f).add(g)}distanceSqToLine3(a,b=void 0,c){let q,t,v;if(b===void 0)b=Ie;if(c===void 0)c=Je;let i=1e-8*1e-8,d,e,j=this.start,k=a.start,l=this.end,m=a.end;Fe.subVectors(l,j);Ge.subVectors(m,k);He.subVectors(j,k);let f=Fe.dot(Fe),g=Ge.dot(Ge),h=Ge.dot(He);if(f<=i&&g<=i){let f;b.copy(j);c.copy(k);return(f=c,b).distanceToSquared(f)}if(f<=i){d=0;e=h/g;e=p(e,0,1)}else{let a=Fe.dot(He);if(g<=i){e=0;d=p(-a/f,0,1)}else{let b=Fe.dot(Ge),c=f*g-b*b;if(c!=0)d=p((b*h-a*g)/c,0,1);else d=0;e=(b*d+h)/g;if(e<0){e=0;d=p(-a/f,0,1)}else if(e>1){e=1;d=p((b-a)/f,0,1)}}}let o=b.copy(j);(q=d,o).addScaledVector(Fe,q);let s=c.copy(k);(t=e,s).addScaledVector(Ge,t);return(v=c,b).distanceToSquared(v)}applyMatrix4(a){this.start.applyMatrix4(a);this.end.applyMatrix4(a);return this}equals(a){let c,d,e,b=a.start;return(c=this.start,b).equals(c)&&(d=a.end,(e=this.end,d).equals(e))}clone(){return new this.constructor().copy(this)}},Ke=class Sphere{constructor(a=void 0,b){if(a===void 0)a=new pe;if(b===void 0)b=-1;this.isSphere=!0;this.center=a;this.radius=b}set(a,b){this.center.copy(a);this.radius=b;return this}setFromPoints(a,b){let d=this.center;if(b!==void 0)d.copy(b);else{if(Le===null)Le=new Oe;Le.setFromPoints(a).getCenter(d)}let c=0,e=a.length;for(let b=0;b<e;++b)c=Math.max(c,d.distanceToSquared(a[b]));this.radius=Math.sqrt(c);return this}copy(a){let c,b=this.center;(c=a.center,b).copy(c);this.radius=a.radius;return this}isEmpty(){return this.radius<0}makeEmpty(){this.center.set(0,0,0);this.radius=-1;return this}containsPoint(a){return a.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(a){return a.distanceTo(this.center)-this.radius}intersectsSphere(a){let b=this.radius+a.radius,c=a.center,d=this.center,e=c.x-d.x,f=c.y-d.y,g=c.z-d.z;return e*e+f*f+g*g<=b*b}intersectsBox(a){return a.intersectsSphere(this)}intersectsPlane(a){return Math.abs(a.distanceToPoint(this.center))<=this.radius}clampPoint(a,b){let c=this.center.distanceToSquared(a);b.copy(a);if(c>this.radius*this.radius){let d;b.sub(this.center).normalize();let c=b.multiplyScalar(this.radius);(d=this.center,c).add(d)}return b}getBoundingBox(a){return this.isEmpty()?(a.makeEmpty(),a):(a.set(this.center,this.center),a.expandByScalar(this.radius),a)}applyMatrix4(a){this.center.applyMatrix4(a);this.radius=this.radius*a.getMaxScaleOnAxis();return this}translate(a){this.center.add(a);return this}expandByPoint(a){let d;if(this.isEmpty()){this.center.copy(a);this.radius=0;return this}let c=Me;(d=this.center,c).subVectors(a,d);let b=Me.lengthSq();if(b>this.radius*this.radius){let e,f,a=Math.sqrt(b),c=(a-this.radius)*.5,d=this.center;(e=Me,f=c/a,d).addScaledVector(e,f);this.radius=this.radius+c}return this}union(a){let c;if(a.isEmpty())return this;if(this.isEmpty()){this.copy(a);return this}let b=this.center;if((c=a.center,b).equals(c))this.radius=Math.max(this.radius,a.radius);else{let c,d,f,g,h,i,j,k,l,m,n,b=Ne,e=(c=a.center,d=this.center,b).subVectors(c,d);(f=a.radius,e).setLength(f);(g=Me,i=(h=a.center,g).copy(h),this).expandByPoint((j=Ne,i).add(j));(k=Me,m=(l=a.center,k).copy(l),this).expandByPoint((n=Ne,m).sub(n))}return this}equals(a){let c,b=a.center;return(c=this.center,b).equals(c)&&a.radius==this.radius}clone(){return new this.constructor().copy(this)}toJSON(){return{radius:this.radius,center:this.center.toArray()}}fromJSON(a){let c;this.radius=a.radius;let b=this.center;(c=a.center,b).fromArray(c);return this}},Oe=class Box3{constructor(a=void 0,b){if(a===void 0)a=new pe(1/0,1/0,1/0);if(b===void 0)b=new pe(-1/0,-1/0,-1/0);this.isBox3=!0;this.min=a;this.max=b}set(a,b){this.min.copy(a);this.max.copy(b);return this}setFromArray(a){this.makeEmpty();let b=a.length;for(let c=0;c<b;c=c+3){let b,d;(b=Qe,this).expandByPoint((d=c,b).fromArray(a,d))}return this}setFromBufferAttribute(a){this.makeEmpty();let b=a.count;for(let c=0;c<b;++c){let b,d;(b=Qe,this).expandByPoint((d=c,b).fromBufferAttribute(a,d))}return this}setFromPoints(a){this.makeEmpty();let b=a.length;for(let c=0;c<b;++c)this.expandByPoint(a[c]);return this}setFromCenterAndSize(a,b){let c=Qe.copy(b).multiplyScalar(.5);this.min.copy(a).sub(c);this.max.copy(a).add(c);return this}setFromObject(a,b=!1){this.makeEmpty();return this.expandByObject(a,b)}clone(){return new this.constructor().copy(this)}copy(a){let c,e,b=this.min;(c=a.min,b).copy(c);let d=this.max;(e=a.max,d).copy(e);return this}makeEmpty(){let a=1/0,b=this.min;b.z=a;b.y=a;b.x=a;let c=this.max;c.z=-a;c.y=-a;c.x=-a;return this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(a){let b;return this.isEmpty()?a.set(0,0,0):(b=a.addVectors(this.min,this.max),b.multiplyScalar(.5))}getSize(a){return this.isEmpty()?a.set(0,0,0):a.subVectors(this.max,this.min)}expandByPoint(a){let b=this.min;b.x=Math.min(b.x,a.x);b.y=Math.min(b.y,a.y);b.z=Math.min(b.z,a.z);let c=this.max;c.x=Math.max(c.x,a.x);c.y=Math.max(c.y,a.y);c.z=Math.max(c.z,a.z);return this}expandByVector(a){this.min.sub(a);this.max.add(a);return this}expandByScalar(a){let c,b=this.min;(c=-a,b).addScalar(c);this.max.addScalar(a);return this}expandByObject(a,b=!1){a.updateWorldMatrix(!1,!1);let c=a.geometry;if(c!==void 0){let d=c.getAttribute("position");if(b===!0&&d!==void 0&&a.isInstancedMesh!==!0&&a.isBatchedMesh!==!0){let b=d.count;for(let c=0;c<b;++c){let e;if(a.isMesh===!0)a.getVertexPosition(c,Qe);else{let b,a=Qe;(b=c,a).fromBufferAttribute(d,b)}let b=Qe;(e=a.matrixWorld,b).applyMatrix4(e);this.expandByPoint(Qe)}}else{let d;if(a.boundingBox!==void 0){let c;if(a.boundingBox===null)a.computeBoundingBox();let b=Re;(c=a.boundingBox,b).copy(c)}else{let b;if(c.boundingBox===null)c.computeBoundingBox();let a=Re;(b=c.boundingBox,a).copy(b)}let b=Re;(d=a.matrixWorld,b).applyMatrix4(d);this.union(Re)}}let d=a.children,e=d.length;for(let a=0;a<e;++a)this.expandByObject(d[a],b);return this}containsPoint(a){return a.x>=this.min.x&&a.x<=this.max.x&&a.y>=this.min.y&&a.y<=this.max.y&&a.z>=this.min.z&&a.z<=this.max.z}containsBox(a){return this.min.x<=a.min.x&&a.max.x<=this.max.x&&this.min.y<=a.min.y&&a.max.y<=this.max.y&&this.min.z<=a.min.z&&a.max.z<=this.max.z}getParameter(a,b){return b.set((a.x-this.min.x)/(this.max.x-this.min.x),(a.y-this.min.y)/(this.max.y-this.min.y),(a.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(a){return a.max.x>=this.min.x&&a.min.x<=this.max.x&&a.max.y>=this.min.y&&a.min.y<=this.max.y&&a.max.z>=this.min.z&&a.min.z<=this.max.z}intersectsSphere(a){let b=a.center,c=this.min,d=this.max,e=b.x,f=b.y,g=b.z,h=p(e,c.x,d.x)-e,i=p(f,c.y,d.y)-f,j=p(g,c.z,d.z)-g,k=a.radius;return h*h+i*i+j*j<=k*k}intersectsPlane(a){let d=a.normal,b,c;if(d.x>0){b=d.x*this.min.x;c=d.x*this.max.x}else{b=d.x*this.max.x;c=d.x*this.min.x}if(d.y>0){b=b+d.y*this.min.y;c=c+d.y*this.max.y}else{b=b+d.y*this.max.y;c=c+d.y*this.min.y}if(d.z>0){b=b+d.z*this.min.z;c=c+d.z*this.max.z}else{b=b+d.z*this.max.z;c=c+d.z*this.min.z}return b<=-a.constant&&c>=-a.constant}intersectsTriangle(a){let d,e,g,h,j,k,m,n,p,q,s,t,v,w,x,y,z;if(this.isEmpty())return!1;this.getCenter(Ye);let c=Ze;(d=this.max,e=Ye,c).subVectors(d,e);let f=Se;(g=a.a,h=Ye,f).subVectors(g,h);let i=Te;(j=a.b,k=Ye,i).subVectors(j,k);let l=Ue;(m=a.c,n=Ye,l).subVectors(m,n);let o=Ve;(p=Te,q=Se,o).subVectors(p,q);let r=We;(s=Ue,t=Te,r).subVectors(s,t);let u=Xe;(v=Se,w=Ue,u).subVectors(v,w);let b=[0,-Ve.z,Ve.y,0,-We.z,We.y,0,-Xe.z,Xe.y,Ve.z,0,-Ve.x,We.z,0,-We.x,Xe.z,0,-Xe.x,-Ve.y,Ve.x,0,-We.y,We.x,0,-Xe.y,Xe.x,0];return!Pe(b,Se,Te,Ue,Ze)?!1:(b=[1,0,0,0,1,0,0,0,1],!Pe(b,Se,Te,Ue,Ze)?!1:(x=$e,(y=Ve,z=We,x).crossVectors(y,z),b=[$e.x,$e.y,$e.z],Pe(b,Se,Te,Ue,Ze)))}clampPoint(a,b){let d,e,c=b.copy(a);return(d=this.min,e=this.max,c).clamp(d,e)}distanceToPoint(a){return this.clampPoint(a,Qe).distanceTo(a)}getBoundingSphere(a){if(this.isEmpty())a.makeEmpty();else{this.getCenter(a.center);a.radius=this.getSize(Qe).length()*.5}return a}intersect(a){let c,e,b=this.min;(c=a.min,b).max(c);let d=this.max;(e=a.max,d).min(e);if(this.isEmpty())this.makeEmpty();return this}union(a){let c,e,b=this.min;(c=a.min,b).min(c);let d=this.max;(e=a.max,d).max(e);return this}applyMatrix4(a){if(this.isEmpty())return this;let h=a.elements,i=this.min.x,j=this.min.y,k=this.min.z,l=this.max.x,m=this.max.y,n=this.max.z,o=1/0,b=o,c=o,d=o,e=-o,f=-o,g=-o;for(let a=0;a<8;++a){let o=(a&4)==0?i:l,p=(a&2)==0?j:m,q=(a&1)==0?k:n,r=1/(h[3]*o+h[7]*p+h[11]*q+h[15]),s=(h[0]*o+h[4]*p+h[8]*q+h[12])*r,t=(h[1]*o+h[5]*p+h[9]*q+h[13])*r,u=(h[2]*o+h[6]*p+h[10]*q+h[14])*r;b=Math.min(b,s);c=Math.min(c,t);d=Math.min(d,u);e=Math.max(e,s);f=Math.max(f,t);g=Math.max(g,u)}let p=this.min;p.x=b;p.y=c;p.z=d;let q=this.max;q.x=e;q.y=f;q.z=g;return this}translate(a){this.min.add(a);this.max.add(a);return this}equals(a){let c,d,e,b=a.min;return(c=this.min,b).equals(c)&&(d=a.max,(e=this.max,d).equals(e))}toJSON(){return{min:this.min.toArray(),max:this.max.toArray()}}fromJSON(a){let c,e,b=this.min;(c=a.min,b).fromArray(c);let d=this.max;(e=a.max,d).fromArray(e);return this}},Pe=(a,b,c,d,e)=>{let f=a.length-3;for(let g=0;g<=f;g=g+3){let f=a[g],h=a[g+1],i=a[g+2],j=e.x*Math.abs(f)+e.y*Math.abs(h)+e.z*Math.abs(i),k=b.x*f+b.y*h+b.z*i,l=c.x*f+c.y*h+c.z*i,m=d.x*f+d.y*h+d.z*i;if(Math.max(-Math.max(Math.max(k,l),m),Math.min(Math.min(k,l),m))>j)return!1}return!0},_e=class Plane{constructor(a=void 0,b){if(a===void 0)a=new pe(1,0,0);if(b===void 0)b=0;this.isPlane=!0;this.normal=a;this.constant=b}set(a,b){this.normal.copy(a);this.constant=b;return this}setComponents(a,b,c,d){this.normal.set(a,b,c);this.constant=d;return this}setFromNormalAndCoplanarPoint(a,b){this.normal.copy(a);this.constant=-b.dot(this.normal);return this}setFromCoplanarPoints(a,b,c){let g,f=af.subVectors(c,b),d=(g=bf,f).cross(g.subVectors(a,b)).normalize();this.setFromNormalAndCoplanarPoint(d,a);return this}copy(a){let c,b=this.normal;(c=a.normal,b).copy(c);this.constant=a.constant;return this}normalize(){let b=1/this.normal.length();this.normal.multiplyScalar(b);this.constant=this.constant*b;return this}negate(){this.constant=this.constant*-1;this.normal.negate();return this}distanceToPoint(a){let b=this.normal;return b.x*a.x+b.y*a.y+b.z*a.z+this.constant}distanceToSphere(a){return this.distanceToPoint(a.center)-a.radius}projectPoint(a,b){let d,e,c=b.copy(a);return(d=this.normal,e=-this.distanceToPoint(a),c).addScaledVector(d,e)}intersectLine(a,b,c=void 0){let h;if(c===void 0)c=!0;let d=a.delta(af),e=this.normal.dot(d);if(e==0){if(this.distanceToPoint(a.start)==0)return b.copy(a.start);return null}let g=a.start,i=-((h=this.normal,g).dot(h)+this.constant)/e;if(c===!0&&(i<0||i>1))return null;return b.copy(a.start).addScaledVector(d,i)}intersectsLine(a){let b=this.distanceToPoint(a.start),c=this.distanceToPoint(a.end);return b<0&&c>0||c<0&&b>0}intersectsBox(a){return a.intersectsPlane(this)}intersectsSphere(a){return a.intersectsPlane(this)}coplanarPoint(a){let c,b=a.copy(this.normal);return(c=-this.constant,b).multiplyScalar(c)}applyMatrix4(a,b){let h,c;if(b)c=b;else{if(cf===null)cf=new da(void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0);c=cf.getNormalMatrix(a)}let d=this.coplanarPoint(af).applyMatrix4(a),g=this.normal,e=(h=c,g).applyMatrix3(h).normalize();this.constant=-d.dot(e);return this}translate(a){this.constant=this.constant-a.dot(this.normal);return this}equals(a){let c,b=a.normal;return(c=this.normal,b).equals(c)&&a.constant==this.constant}clone(){return new this.constructor().copy(this)}toJSON(){return{normal:this.normal.toArray(),constant:this.constant}}fromJSON(a){let c,b=this.normal;(c=a.normal,b).fromArray(c);this.constant=a.constant;return this}},df=class Box2{constructor(a=void 0,b){if(a===void 0)a=new S(1/0,1/0);if(b===void 0)b=new S(-1/0,-1/0);this.isBox2=!0;this.min=a;this.max=b}set(a,b){this.min.copy(a);this.max.copy(b);return this}setFromPoints(a){this.makeEmpty();let b=a.length;for(let c=0;c<b;++c)this.expandByPoint(a[c]);return this}setFromCenterAndSize(a,b){let c=ef.copy(b).multiplyScalar(.5);this.min.copy(a).sub(c);this.max.copy(a).add(c);return this}clone(){return new this.constructor().copy(this)}copy(a){let c,e,b=this.min;(c=a.min,b).copy(c);let d=this.max;(e=a.max,d).copy(e);return this}makeEmpty(){let a=1/0,b=this.min;this.min.y=a;b.x=a;let c=this.max,d=this.max,e=-a;d.y=e;c.x=e;return this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y}getCenter(a){let b;return this.isEmpty()?a.set(0,0):(b=a.addVectors(this.min,this.max),b.multiplyScalar(.5))}getSize(a){return this.isEmpty()?a.set(0,0):a.subVectors(this.max,this.min)}expandByPoint(a){this.min.min(a);this.max.max(a);return this}expandByVector(a){this.min.sub(a);this.max.add(a);return this}expandByScalar(a){let c,b=this.min;(c=-a,b).addScalar(c);this.max.addScalar(a);return this}containsPoint(a){return a.x>=this.min.x&&a.x<=this.max.x&&a.y>=this.min.y&&a.y<=this.max.y}containsBox(a){return this.min.x<=a.min.x&&a.max.x<=this.max.x&&this.min.y<=a.min.y&&a.max.y<=this.max.y}getParameter(a,b){return b.set((a.x-this.min.x)/(this.max.x-this.min.x),(a.y-this.min.y)/(this.max.y-this.min.y))}intersectsBox(a){return a.max.x>=this.min.x&&a.min.x<=this.max.x&&a.max.y>=this.min.y&&a.min.y<=this.max.y}clampPoint(a,b){let d,e,c=b.copy(a);return(d=this.min,e=this.max,c).clamp(d,e)}distanceToPoint(a){return this.clampPoint(a,ef).distanceTo(a)}intersect(a){let c,e,b=this.min;(c=a.min,b).max(c);let d=this.max;(e=a.max,d).min(e);if(this.isEmpty())this.makeEmpty();return this}union(a){let c,e,b=this.min;(c=a.min,b).min(c);let d=this.max;(e=a.max,d).max(e);return this}translate(a){this.min.add(a);this.max.add(a);return this}equals(a){let c,d,e,b=a.min;return(c=this.min,b).equals(c)&&(d=a.max,(e=this.max,d).equals(e))}},ff=class Interpolant{constructor(a,b,c,d){this.parameterPositions=a;this._cachedIndex=0;this.resultBuffer=d!==void 0?d:new b.constructor(c);this.sampleValues=b;this.valueSize=c;this.settings=null;this.DefaultSettings_={}}evaluate(a){let j=this.parameterPositions,b=this,c=this._cachedIndex,d=j[c],e=j[c-1],f=!1,g=!1,h=!1,i=0;if(!(a<d)){let k=c+2,g=!1;while(!0){if(d===void 0){if(a<e){g=!0;break}c=j.length;this._cachedIndex=c;return b.copySampleValue_(c-1)}if(c==k)break;e=d;++c;d=j[c];if(a<d){f=!0;break}}if(!g&&!f){i=j.length;h=!0}}if(!f&&!h)if(!(a>=e)){let g=j[1];if(a<g){c=2;e=g}let k=c-2;while(!0){if(e===void 0){this._cachedIndex=0;return b.copySampleValue_(0)}if(c==k)break;d=e;--c;e=j[c-1];if(a>=e){f=!0;break}}if(!f){i=c;c=0;h=!0}}else g=!0;if(h){while(c<i){let b=c+i>>>1;if(a<j[b])i=b;else c=b+1}d=j[c];e=j[c-1];if(e===void 0){this._cachedIndex=0;return b.copySampleValue_(0)}if(d===void 0){c=j.length;this._cachedIndex=c;return b.copySampleValue_(c-1)}}if(!g){this._cachedIndex=c;b.intervalChanged_(c,e,d)}return b.interpolate_(c,e,a,d)}getSettings_(){return this.settings||this.DefaultSettings_}copySampleValue_(a){let b=this.resultBuffer,c=this.sampleValues,d=this.valueSize,e=a*d;for(let a=0;a!=d;++a)b[a]=c[e+a];return b}},hf=class LinearInterpolant extends ff{constructor(a,b,c,d){super(a,b,c,d)}interpolate_(a,b,c,d){let e=this.resultBuffer,f=this.sampleValues,g=this.valueSize,h=a*g,i=h-g,j=(c-b)/(d-b),k=1-j;for(let a=0;a!=g;++a)e[a]=f[i+a]*k+f[h+a]*j;return e}},jf=class DiscreteInterpolant extends ff{constructor(a,b,c,d){super(a,b,c,d)}interpolate_(a){return this.copySampleValue_(a-1)}},kf=class CubicInterpolant extends ff{constructor(a,b,c,d){super(a,b,c,d);this._weightPrev=-0;this._offsetPrev=-0;this._weightNext=-0;this._offsetNext=-0;this.DefaultSettings_={endingStart:2400,endingEnd:2400}}intervalChanged_(a,b,c){let i=this.parameterPositions,d=a-2,e=a+1,j=i[d],k=i[e],f=j,g=k;if(j===void 0){let e=this.getSettings_().endingStart;if(e===2401){d=a;f=2*b-c}else if(e===2402){d=i.length-2;f=b+i[d]-i[d+1]}else{d=a;f=c}}if(k===void 0){let d=this.getSettings_().endingEnd;if(d===2401){e=a;g=2*c-b}else if(d===2402){e=1;g=c+i[1]-i[0]}else{e=a-1;g=b}}let l=(c-b)*.5,m=this.valueSize,h=this;h._weightPrev=l/(b-f);h._weightNext=l/(g-c);h._offsetPrev=d*m;h._offsetNext=e*m}interpolate_(a,b,c,d){let j=this.resultBuffer,k=this.sampleValues,l=this.valueSize,e=this,m=a*l,n=m-l,f=e._offsetPrev,g=e._offsetNext,h=e._weightPrev,i=e._weightNext,o=(c-b)/(d-b),p=o*o,q=p*o,r=-h*q+2*h*p-h*o,s=(1+h)*q+(-1.5-2*h)*p+(-.5+h)*o+1,t=(-1-i)*q+(1.5+i)*p+.5*o,u=i*q-i*p;for(let a=0;a!=l;++a)j[a]=r*k[f+a]+s*k[n+a]+t*k[m+a]+u*k[g+a];return j}},mf=(a,b,c,d,e)=>{let f=1-a;return f*f*f*b+3*f*f*a*c+3*f*a*a*d+a*a*a*e},nf=(a,b,c,d,e)=>{let f=1-a;return 3*f*f*(c-b)+6*f*a*(d-c)+3*a*a*(e-d)},lf=class BezierInterpolant extends ff{constructor(a=void 0,b,c,d){super(a,b,c,d)}interpolate_(a,b,c,d){let h=this.resultBuffer,i=this.sampleValues,j=this.valueSize,k=a*j,l=k-j,e=this,m=e.inTangents,n=e.outTangents,g=!1;if(m)g=n;if(!m||!g){let a=(c-b)/(d-b),e=1-a;for(let b=0;b!=j;++b)h[b]=i[l+b]*e+i[k+b]*a;return h}let o=j*2,p=a-1;for(let e=0;e!=j;++e){let f=i[l+e],g=i[k+e],u=p*o+e*2,j=n[u],q=n[u+1],v=a*o+e*2,r=m[v],s=m[v+1],t=(c-b)/(d-b);for(let a=0;a<8;++a){let e=mf(t,b,j,r,d)-c;if(Math.abs(e)<1e-10)break;let a=nf(t,b,j,r,d);if(Math.abs(a)<1e-10)break;t=Math.max(0,Math.min(1,t-e/a))}h[e]=mf(t,f,q,s,g)}return h}},of=class QuaternionLinearInterpolant extends ff{constructor(a,b,c,d){super(a,b,c,d)}interpolate_(a,b,c,d){let f=this.resultBuffer,g=this.sampleValues,h=this.valueSize,i=(c-b)/(d-b),e=a*h;for(let a=e+h;e!=a;e=e+4)Z(f,0,g,e-h,g,e,i);return f}},qf=function(a,b,c,d){let r,e=b.x,f=b.y,g=b.z,h=c.x-e,i=c.y-f,j=c.z-g,k=a.x-e,l=a.y-f,m=a.z-g,n=i*m-j*l,o=j*k-h*m,p=h*l-i*k,q=n*n+o*o+p*p;return q>0?(r=1/Math.sqrt(q),d.set(n*r,o*r,p*r)):d.set(0,0,0)},rf=(a,b,c,d,e)=>{let x,y,z,f=b.x,g=b.y,h=b.z,i=d.x-f,j=d.y-g,k=d.z-h,l=c.x-f,m=c.y-g,n=c.z-h,o=a.x-f,p=a.y-g,q=a.z-h,r=i*i+j*j+k*k,s=i*l+j*m+k*n,t=i*o+j*p+k*q,u=l*l+m*m+n*n,v=l*o+m*p+n*q,w=r*u-s*s;return w==0?(e.set(0,0,0),!1):(x=1/w,y=(u*t-s*v)*x,z=(r*v-s*t)*x,e.set(1-y-z,z,y),!0)},sf=function(a,b,c,d,e){if(!rf(a,b,c,d,e))return null;return e},tf=function(a,b,c,d){return!rf(a,b,c,d,yf)?!1:yf.x>=0&&yf.y>=0&&yf.x+yf.y<=1},uf=function(a,b,c,d,e,f,g,h){if(!rf(a,b,c,d,yf)){h.x=0;h.y=0;if("z" in h)h.z=0;if("w" in h)h.w=0;return null}h.setScalar(0);h.addScaledVector(e,yf.x);h.addScaledVector(f,yf.y);h.addScaledVector(g,yf.z);return h},vf=(a,b,c)=>{a.x=b.getX(c);a.y=b.getY(c);a.z=b.getZ(c);a.w=b.getW(c)},wf=function(a,b,c,d,e,f){vf(Ff,a,b);vf(Gf,a,c);vf(Hf,a,d);f.setScalar(0);f.addScaledVector(Ff,e.x);f.addScaledVector(Gf,e.y);f.addScaledVector(Hf,e.z);return f},xf=function(a,b,c,d){let e=b.x,f=b.y,g=b.z,h=c.x-e,i=c.y-f,j=c.z-g,k=a.x-e,l=a.y-f,m=a.z-g,n=i*m-j*l,o=j*k-h*m,p=h*l-i*k;return n*d.x+o*d.y+p*d.z<0},pf=class Triangle{constructor(a=void 0,b,c){if(a===void 0)a=new pe;if(b===void 0)b=new pe;if(c===void 0)c=new pe;this.a=a;this.b=b;this.c=c}set(a,b,c){this.a.copy(a);this.b.copy(b);this.c.copy(c);return this}setFromPointsAndIndices(a,b,c,d){let f,h,j,e=this.a;(f=a[b],e).copy(f);let g=this.b;(h=a[c],g).copy(h);let i=this.c;(j=a[d],i).copy(j);return this}setFromAttributeAndIndices(a,b,c,d){this.a.fromBufferAttribute(a,b);this.b.fromBufferAttribute(a,c);this.c.fromBufferAttribute(a,d);return this}clone(){return new this.constructor().copy(this)}copy(a){let c,e,g,b=this.a;(c=a.a,b).copy(c);let d=this.b;(e=a.b,d).copy(e);let f=this.c;(g=a.c,f).copy(g);return this}getArea(){let a=this.a,b=this.b,c=this.c,d=b.x,e=b.y,f=b.z,g=c.x-d,h=c.y-e,i=c.z-f,j=a.x-d,k=a.y-e,l=a.z-f,m=h*l-i*k,n=i*j-g*l,o=g*k-h*j;return Math.sqrt(m*m+n*n+o*o)*.5}getMidpoint(a){let c,e,b=a.addVectors(this.a,this.b),d=(c=this.c,b).add(c);return(e=1/3,d).multiplyScalar(e)}getNormal(a){return qf(this.a,this.b,this.c,a)}getPlane(a){return a.setFromCoplanarPoints(this.a,this.b,this.c)}getBarycoord(a,b){return sf(a,this.a,this.b,this.c,b)}getInterpolation(a,b,c,d,e){return uf(a,this.a,this.b,this.c,b,c,d,e)}containsPoint(a){return tf(a,this.a,this.b,this.c)}isFrontFacing(a){return xf(this.a,this.b,this.c,a)}intersectsBox(a){return a.intersectsTriangle(this)}closestPointToPoint(a,b){let m,n,o,p,q,r,s,t,u,v,w,i=this.a,j=this.b,k=this.c;zf.subVectors(j,i);Af.subVectors(k,i);Cf.subVectors(a,i);let c=zf.dot(Cf),d=Af.dot(Cf);if(c<=0&&d<=0)return b.copy(i);Df.subVectors(a,j);let e=zf.dot(Df),f=Af.dot(Df);if(e>=0&&f<=e)return b.copy(j);let l=c*f-e*d;if(l<=0&&c>=0&&e<=0&&c-e>0){let a=c/(c-e);return b.copy(i).addScaledVector(zf,a)}Ef.subVectors(a,k);let g=zf.dot(Ef),h=Af.dot(Ef);return h>=0&&g<=h?b.copy(k):(m=g*d-c*h,m<=0&&d>=0&&h<=0?(n=d/(d-h),o=b.copy(i),o.addScaledVector(Af,n)):(p=e*h-g*f,p<=0&&f-e>=0&&g-h>=0?(Bf.subVectors(k,j),q=(f-e)/(f-e+(g-h)),r=b.copy(j),r.addScaledVector(Bf,q)):(s=1/(p+m+l),t=m*s,u=l*s,v=b.copy(i),w=v.addScaledVector(zf,t),w.addScaledVector(Af,u))))}equals(a){let c,d,e,f,g,b=a.a;return(c=this.a,b).equals(c)&&(d=a.b,(e=this.b,d).equals(e))&&(f=a.c,(g=this.c,f).equals(g))}},If=class Ray{constructor(a=void 0,b){if(a===void 0)a=new pe;if(b===void 0)b=new pe(0,0,-1);this.origin=a;this.direction=b}set(a,b){this.origin.copy(a);this.direction.copy(b);return this}copy(a){let c,e,b=this.origin;(c=a.origin,b).copy(c);let d=this.direction;(e=a.direction,d).copy(e);return this}at(a,b){let d,c=b.copy(this.origin);return(d=this.direction,c).addScaledVector(d,a)}lookAt(a){let d,c=this.direction.copy(a);(d=this.origin,c).sub(d).normalize();return this}recast(a){let c,b=this.origin;(c=this.at(a,Jf),b).copy(c);return this}closestPointToPoint(a,b){let d,e;b.subVectors(a,this.origin);let c=b.dot(this.direction);return c<0?b.copy(this.origin):(d=b.copy(this.origin),(e=this.direction,d).addScaledVector(e,c))}distanceToPoint(a){return Math.sqrt(this.distanceSqToPoint(a))}distanceSqToPoint(a){let n,o,p,q,r,s,b=this.origin,c=this.direction,d=b.x,e=b.y,f=b.z,g=a.x,h=a.y,i=a.z,j=c.x,k=c.y,l=c.z,m=(g-d)*j+(h-e)*k+(i-f)*l;return m<0?(n=d-g,o=e-h,p=f-i,n*n+o*o+p*p):(q=d+j*m-g,r=e+k*m-h,s=f+l*m-i,q*q+r*r+s*s)}distanceSqToSegment(a,b,c,d){Kf.copy(a).add(b).multiplyScalar(.5);Lf.copy(b).sub(a).normalize();Mf.copy(this.origin).sub(Kf);let r=a.distanceTo(b)*.5,t=-this.direction.dot(Lf),e=Mf.dot(this.direction),u=-Mf.dot(Lf),f=Mf.lengthSq(),g=Math.abs(1-t*t),h=0,i=0,j=0;if(g>0){h=t*u-e;i=t*e-u;let a=r*g;if(h>=0){if(i>=-a){if(i<=a){let a=1/g;h=h*a;i=i*a;j=h*(h+t*i+2*e)+i*(t*h+i+2*u)+f}else{i=r;h=Math.max(0,-(t*i+e));j=-h*h+i*(i+2*u)+f}}else{i=-r;h=Math.max(0,-(t*i+e));j=-h*h+i*(i+2*u)+f}}else if(i<=-a){h=Math.max(0,-(-t*r+e));i=h>0?-r:Math.min(Math.max(-r,-u),r);j=-h*h+i*(i+2*u)+f}else if(i<=a){h=0;i=Math.min(Math.max(-r,-u),r);j=i*(i+2*u)+f}else{h=Math.max(0,-(t*r+e));i=h>0?r:Math.min(Math.max(-r,-u),r);j=-h*h+i*(i+2*u)+f}}else{i=t>0?-r:r;h=Math.max(0,-(t*i+e));j=-h*h+i*(i+2*u)+f}if(c){let b,e,f,d=(b=this.origin,c).copy(b);(e=this.direction,f=h,d).addScaledVector(e,f)}if(d){let c,b=d.copy(Kf);(c=i,b).addScaledVector(Lf,c)}return j}intersectSphere(a,b){if(a.radius<0)return null;let d=a.center,e=this.origin,f=this.direction,g=d.x-e.x,h=d.y-e.y,i=d.z-e.z,j=g*f.x+h*f.y+i*f.z,k=g*g+h*h+i*i-j*j,l=a.radius*a.radius;if(k>l)return null;let c=Math.sqrt(l-k),m=j-c,n=j+c;if(n<0)return null;return m<0?this.at(n,b):this.at(m,b)}intersectsSphere(a){return a.radius<0?!1:this.distanceSqToPoint(a.center)<=a.radius*a.radius}distanceToPlane(a){let d,f,c=a.normal,b=(d=this.direction,c).dot(d);if(b==0){if(a.distanceToPoint(this.origin)==0)return 0;return null}let e=this.origin,g=-((f=a.normal,e).dot(f)+a.constant)/b;if(g>=0)return g;return null}intersectPlane(a,b){let c=this.distanceToPlane(a);if(c===null)return null;return this.at(c,b)}intersectsPlane(a){let e,b=a.distanceToPoint(this.origin);if(b==0)return!0;let d=a.normal;return(e=this.direction,d).dot(e)*b<0||!1}intersectBox(a,b){let c=0,d=0,e=0,f=0,g=0,h=0,i=this.direction,j=1/i.x,k=1/i.y,l=1/i.z,m=this.origin,n=a.min,o=a.max;if(j>=0){c=(n.x-m.x)*j;d=(o.x-m.x)*j}else{c=(o.x-m.x)*j;d=(n.x-m.x)*j}if(k>=0){e=(n.y-m.y)*k;f=(o.y-m.y)*k}else{e=(o.y-m.y)*k;f=(n.y-m.y)*k}if(c>f||e>d)return null;if(e>c||c!=c)c=e;if(f<d||d!=d)d=f;if(l>=0){g=(n.z-m.z)*l;h=(o.z-m.z)*l}else{g=(o.z-m.z)*l;h=(n.z-m.z)*l}if(c>h||g>d)return null;if(g>c||c!=c)c=g;if(h<d||d!=d)d=h;if(d<0)return null;let p=c>=0?c:d;return this.at(p,b)}intersectsBox(a){return this.intersectBox(a,Jf)!==null}intersectTriangle(a,b,c,d,e){let v=this.origin,w=this.direction,x=w.x,y=w.y,z=w.z,A=a.x-v.x,B=a.y-v.y,C=a.z-v.z,D=b.x-v.x,E=b.y-v.y,F=b.z-v.z,G=c.x-v.x,H=c.y-v.y,I=c.z-v.z,f=Math.abs(x),g=Math.abs(y),h=Math.abs(z),i=0,j=0,k=0,l=0,m=0,n=0,o=0,p=0,q=0,r=0,s=0,t=0;if(f>=g&&f>=h){k=x;n=A;q=D;t=G;if(x>=0){i=y;j=z;l=B;m=C;o=E;p=F;r=H;s=I}else{i=z;j=y;l=C;m=B;o=F;p=E;r=I;s=H}}else if(g>=h){k=y;n=B;q=E;t=H;if(y>=0){i=z;j=x;l=C;m=A;o=F;p=D;r=I;s=G}else{i=x;j=z;l=A;m=C;o=D;p=F;r=G;s=I}}else{k=z;n=C;q=F;t=I;if(z>=0){i=x;j=y;l=A;m=B;o=D;p=E;r=G;s=H}else{i=y;j=x;l=B;m=A;o=E;p=D;r=H;s=G}}if(k==0)return null;let J=i/k,K=j/k,L=1/k,M=l-J*n,N=m-K*n,O=o-J*q,P=p-K*q,Q=r-J*t,R=s-K*t,S=Q*P-R*O,T=M*R-N*Q,U=O*N-P*M;if(d){if(S<0||T<0||U<0)return null}else if((S<0||T<0||U<0)&&(S>0||T>0||U>0))return null;let V=S+T+U;if(V==0)return null;let W=L*(S*n+T*q+U*t);if(V>0?W<0:W>0)return null;return this.at(W/V,e)}applyMatrix4(a){this.origin.applyMatrix4(a);this.direction.transformDirection(a);return this}equals(a){let c,d,e,b=a.origin;return(c=this.origin,b).equals(c)&&(d=a.direction,(e=this.direction,d).equals(e))}clone(){return new this.constructor().copy(this)}},Of=()=>{if(Pf===null)Pf=new Ke;return Pf},Nf=class Frustum{constructor(a=void 0,b,c,d,e,f){if(a===void 0)a=new _e;if(b===void 0)b=new _e;if(c===void 0)c=new _e;if(d===void 0)d=new _e;if(e===void 0)e=new _e;if(f===void 0)f=new _e;this.planes=[a,b,c,d,e,f]}set(a,b,c,d,e,f){let g=this.planes;g[0].copy(a);g[1].copy(b);g[2].copy(c);g[3].copy(d);g[4].copy(e);g[5].copy(f);return this}copy(a){let b=this.planes;for(let c=0;c<6;++c){let e,d=b[c];(e=a.planes[c],d).copy(e)}return this}setFromProjectionMatrix(a,b=void 0,c){let x,y,z,A,D,E,F,G,J,K,L,M,P,Q,R,S;if(b===void 0)b=2e3;if(c===void 0)c=!1;let u=this.planes,v=a.elements,d=v[0],e=v[1],f=v[2],g=v[3],h=v[4],i=v[5],j=v[6],k=v[7],l=v[8],m=v[9],n=v[10],o=v[11],p=v[12],q=v[13],r=v[14],s=v[15],w=u[0];(x=g-d,y=k-h,z=o-l,A=s-p,w).setComponents(x,y,z,A).normalize();let C=u[1];(D=g+d,E=k+h,F=o+l,G=s+p,C).setComponents(D,E,F,G).normalize();let I=u[2];(J=g+e,K=k+i,L=o+m,M=s+q,I).setComponents(J,K,L,M).normalize();let O=u[3];(P=g-e,Q=k-i,R=o-m,S=s-q,O).setComponents(P,Q,R,S).normalize();if(c){let d,e,h,i;u[4].setComponents(f,j,n,r).normalize();let c=u[5];(d=g-f,e=k-j,h=o-n,i=s-r,c).setComponents(d,e,h,i).normalize()}else{let c,d,e,h,a=u[4];(c=g-f,d=k-j,e=o-n,h=s-r,a).setComponents(c,d,e,h).normalize();if(b===2e3){let b,c,d,e,a=u[5];(b=g+f,c=k+j,d=o+n,e=s+r,a).setComponents(b,c,d,e).normalize()}else if(b===2001)u[5].setComponents(f,j,n,r).normalize();else throw new Error("THREE.Frustum.setFromProjectionMatrix(): Invalid coordinate system: "+b)}return this}intersectsObject(a){let b=Of();if(a.boundingSphere!==void 0){let d;if(a.boundingSphere===null)a.computeBoundingSphere();let c=b.copy(a.boundingSphere);(d=a.matrixWorld,c).applyMatrix4(d)}else{let e,c=a.geometry;if(c.boundingSphere===null)c.computeBoundingSphere();let d=b.copy(c.boundingSphere);(e=a.matrixWorld,d).applyMatrix4(e)}return this.intersectsSphere(b)}intersectsSprite(a){let f,b=Of();if(Qf===null)Qf=new S(.5,.5);b.center.set(0,0,0);let e=Qf;b.radius=.7071067811865476+(f=a.center,e).distanceTo(f);b.applyMatrix4(a.matrixWorld);return this.intersectsSphere(b)}intersectsSphere(a){let b=this.planes,c=a.center,d=-a.radius;for(let a=0;a<6;++a){let e=b[a],f=e.normal;if(f.x*c.x+f.y*c.y+f.z*c.z+e.constant<d)return!1}return!0}intersectsBox(a){let b=this.planes,c=a.min,d=a.max;for(let a=0;a<6;++a){let e=b[a],f=e.normal,g=f.x,h=f.y,i=f.z;if(g*(g>0?d.x:c.x)+h*(h>0?d.y:c.y)+i*(i>0?d.z:c.z)+e.constant<0)return!1}return!0}containsPoint(a){let b=this.planes;for(let c=0;c<6;++c){let d=b[c],e=d.normal;if(e.x*a.x+e.y*a.y+e.z*a.z+d.constant<0)return!1}return!0}clone(){return new this.constructor().copy(this)}},Rf=class FrustumArray{constructor(){this.coordinateSystem=2e3;this._frustums=[];this._count=0}setFromArrayCamera(a){let c=a.cameras,d=this._frustums;if(Sf===null)Sf=ce();let b=Sf;for(let a=0;a<c.length;++a){let g,h,e=c[a];b.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse);if(d[a]===void 0)d[a]=new Nf;let f=d[a];(g=e.coordinateSystem,h=e.reversedDepth,f).setFromProjectionMatrix(b,g,h)}this._count=c.length;return this}getFrustum(a){return this._frustums[a]}intersectsObject(a){let b=this._frustums;for(let c=0;c<this._count;++c)if(b[c].intersectsObject(a))return!0;return!1}intersectsSprite(a){let b=this._frustums;for(let c=0;c<this._count;++c)if(b[c].intersectsSprite(a))return!0;return!1}intersectsSphere(a){let b=this._frustums;for(let c=0;c<this._count;++c)if(b[c].intersectsSphere(a))return!0;return!1}intersectsBox(a){let b=this._frustums;for(let c=0;c<this._count;++c)if(b[c].intersectsBox(a))return!0;return!1}containsPoint(a){let b=this._frustums;for(let c=0;c<this._count;++c)if(b[c].containsPoint(a))return!0;return!1}copy(a){this.coordinateSystem=a.coordinateSystem;let b=this._frustums,c=a._frustums;for(let d=0;d<a._count;++d){let e;if(b[d]===void 0)b[d]=new Nf;let a=b[d];(e=c[d],a).copy(e)}this._count=a._count;return this}clone(){return new Rf().copy(this)}},Tf=class Spherical{constructor(a=1,b=0,c=0){this.radius=a;this.phi=b;this.theta=c}set(a,b,c){this.radius=a;this.phi=b;this.theta=c;return this}copy(a){this.radius=a.radius;this.phi=a.phi;this.theta=a.theta;return this}makeSafe(){this.phi=p(this.phi,1e-6,Math.PI-1e-6);return this}setFromVector3(a){return this.setFromCartesianCoords(a.x,a.y,a.z)}setFromCartesianCoords(a,b,c){this.radius=Math.sqrt(a*a+b*b+c*c);if(this.radius==0){this.theta=0;this.phi=0}else{this.theta=Math.atan2(a,c);this.phi=Math.acos(p(b/this.radius,-1,1))}return this}clone(){return new this.constructor().copy(this)}},Uf=class Cylindrical{constructor(a=1,b=0,c=0){this.radius=a;this.theta=b;this.y=c}set(a,b,c){this.radius=a;this.theta=b;this.y=c;return this}copy(a){this.radius=a.radius;this.theta=a.theta;this.y=a.y;return this}setFromVector3(a){return this.setFromCartesianCoords(a.x,a.y,a.z)}setFromCartesianCoords(a,b,c){this.radius=Math.sqrt(a*a+c*c);this.theta=Math.atan2(a,c);this.y=b;return this}clone(){return new this.constructor().copy(this)}},Vf=class Matrix2{constructor(a,b,c,d){this.elements=[1,0,0,1];if(a!==void 0)this.set(a,b,c,d)}identity(){this.set(1,0,0,1);return this}fromArray(a,b=0){for(let c=0;c<4;++c)this.elements[c]=a[c+b];return this}set(a,b,c,d){let e=this.elements;e[0]=a;e[2]=b;e[1]=c;e[3]=d;return this}},Wf=class SphericalHarmonics3{constructor(){this.isSphericalHarmonics3=!0;this.coefficients=[];for(let a=0;a<9;++a)this.coefficients.push(new pe)}set(a){for(let b=0;b<9;++b){let d,c=this.coefficients[b];(d=a[b],c).copy(d)}return this}zero(){for(let a=0;a<9;++a)this.coefficients[a].set(0,0,0);return this}getAt(a,b){let c=a.x,d=a.y,e=a.z,f=this.coefficients;b.copy(f[0]).multiplyScalar(.282095);b.addScaledVector(f[1],.488603*d);b.addScaledVector(f[2],.488603*e);b.addScaledVector(f[3],.488603*c);b.addScaledVector(f[4],1.092548*(c*d));b.addScaledVector(f[5],1.092548*(d*e));b.addScaledVector(f[6],.315392*(3*e*e-1));b.addScaledVector(f[7],1.092548*(c*e));b.addScaledVector(f[8],.546274*(c*c-d*d));return b}getIrradianceAt(a,b){let c=a.x,d=a.y,e=a.z,f=this.coefficients;b.copy(f[0]).multiplyScalar(.886227);b.addScaledVector(f[1],1.023328*d);b.addScaledVector(f[2],1.023328*e);b.addScaledVector(f[3],1.023328*c);b.addScaledVector(f[4],.858086*c*d);b.addScaledVector(f[5],.858086*d*e);b.addScaledVector(f[6],.743125*e*e-.247708);b.addScaledVector(f[7],.858086*c*e);b.addScaledVector(f[8],.429043*(c*c-d*d));return b}add(a){for(let b=0;b<9;++b){let d,c=this.coefficients[b];(d=a.coefficients[b],c).add(d)}return this}addScaledSH(a,b){for(let c=0;c<9;++c){let e,d=this.coefficients[c];(e=a.coefficients[c],d).addScaledVector(e,b)}return this}scale(a){for(let b=0;b<9;++b)this.coefficients[b].multiplyScalar(a);return this}lerp(a,b){for(let c=0;c<9;++c){let e,d=this.coefficients[c];(e=a.coefficients[c],d).lerp(e,b)}return this}equals(a){for(let b=0;b<9;++b){let d,c=this.coefficients[b];if(!(d=a.coefficients[b],c).equals(d))return!1}return!0}copy(a){return this.set(a.coefficients)}clone(){return new this.constructor().copy(this)}fromArray(a,b=0){let c=this.coefficients;for(let d=0;d<9;++d){let f,e=c[d];(f=b+d*3,e).fromArray(a,f)}return this}toArray(a=[],b=0){let c=this.coefficients;for(let d=0;d<9;++d){let f,g,e=c[d];(f=a,g=b+d*3,e).toArray(f,g)}return a}},Xf=function(a,b){let c=a.x,d=a.y,e=a.z;b[0]=.282095;b[1]=.488603*d;b[2]=.488603*e;b[3]=.488603*c;b[4]=1.092548*c*d;b[5]=1.092548*d*e;b[6]=.315392*(3*e*e-1);b[7]=1.092548*c*e;b[8]=.546274*(c*c-d*d)},Yf=a=>a<.04045?a*.0773993808:Math.pow(a*.9478672986+.0521327014,2.4),Zf=a=>a<.0031308?a*12.92:1.055*Math.pow(a,.41666)-.055,$f=(a,b,c,d)=>{if(a.enabled===!1||c===d||!c||!d)return b;let e=a.spaces[c],f=a.spaces[d];if(e.transfer===jd){b.r=Yf(b.r);b.g=Yf(b.g);b.b=Yf(b.b)}if(e.primaries!==f.primaries){b.applyMatrix3(e.toXYZ);b.applyMatrix3(f.fromXYZ)}if(f.transfer===jd){b.r=Zf(b.r);b.g=Zf(b.g);b.b=Zf(b.b)}return b},cg=(a,b,c)=>{let d=c;if(c<0)++d;if(d>1)--d;return d<1/6?a+(b-a)*6*d:d<.5?b:d<2/3?a+(b-a)*6*(2/3-d):a},dg=(a,b)=>{if(a===void 0)return;if(parseFloat(a)<1)warn("Color: Alpha component of "+b+" will be ignored.")},bg=class Color{constructor(a,b,c){this.isColor=!0;this.r=1;this.g=1;this.b=1;this.set(a,b,c)}set(a,b,c){if(b===void 0&&c===void 0){if(a&&a.isColor)this.copy(a);else if(typeof a=="number")this.setHex(a);else if(typeof a=="string")this.setStyle(a)}else this.setRGB(a,b,c);return this}setScalar(a){this.r=a;this.g=a;this.b=a;return this}setHex(a,b=void 0){if(b===void 0)b=gd;let c=Math.floor(a)|0;this.r=(c>>16&255)/255;this.g=(c>>8&255)/255;this.b=(c&255)/255;$f(_f,this,b,_f.workingColorSpace);return this}setRGB(a,b,c,d=void 0){if(d===void 0)d=_f.workingColorSpace;this.r=a;this.g=b;this.b=c;$f(_f,this,d,_f.workingColorSpace);return this}setHSL(a,b,c,d=void 0){if(d===void 0)d=_f.workingColorSpace;let e=q(a,1),f=p(b,0,1),g=p(c,0,1);if(f==0){this.r=g;this.g=g;this.b=g}else{let a=g<=.5?g*(1+f):g+f-g*f,b=2*g-a;this.r=cg(b,a,e+1/3);this.g=cg(b,a,e);this.b=cg(b,a,e-1/3)}$f(_f,this,d,_f.workingColorSpace);return this}setStyle(a,b=void 0){if(b===void 0)b=gd;let c=a+"",d=ig.exec(c);if(d!==null){let e=d[1],c=d[2];if(e==="rgb"||e==="rgba"){let d=jg.exec(c);if(d!==null){dg(d[4],a);return this.setRGB(Math.min(255,parseInt(d[1],10))/255,Math.min(255,parseInt(d[2],10))/255,Math.min(255,parseInt(d[3],10))/255,b)}d=kg.exec(c);if(d!==null){dg(d[4],a);return this.setRGB(Math.min(100,parseFloat(d[1]))/100,Math.min(100,parseFloat(d[2]))/100,Math.min(100,parseFloat(d[3]))/100,b)}}else if(e==="hsl"||e==="hsla"){let d=lg.exec(c);if(d!==null){dg(d[4],a);return this.setHSL(parseFloat(d[1])/360,parseFloat(d[2])/100,parseFloat(d[3])/100,b)}}else warn("Color: Unknown color model "+a)}else{let d=mg.exec(c);if(d!==null){let c=d[1],e=c.length;if(e==3)return this.setRGB(parseInt(c.charAt(0),16)/15,parseInt(c.charAt(1),16)/15,parseInt(c.charAt(2),16)/15,b);else if(e==6)return this.setHex(parseInt(c,16),b);else warn("Color: Invalid hex color "+a)}else if(a&&a.length>0)return this.setColorName(a,b)}return this}setColorName(a,b=void 0){if(b===void 0)b=gd;let c=fg[a.toLowerCase()];if(c!==void 0)this.setHex(c,b);else warn("Color: Unknown color "+a);return this}clone(){let b,c,d,a=this.constructor;return new ((b=this.r,c=this.g,d=this.b,a))(b,c,d)}copy(a){this.r=a.r;this.g=a.g;this.b=a.b;return this}copySRGBToLinear(a){this.r=Yf(a.r);this.g=Yf(a.g);this.b=Yf(a.b);return this}copyLinearToSRGB(a){this.r=Zf(a.r);this.g=Zf(a.g);this.b=Zf(a.b);return this}convertSRGBToLinear(){this.copySRGBToLinear(this);return this}convertLinearToSRGB(){this.copyLinearToSRGB(this);return this}getHex(a=void 0){let b,c;if(a===void 0)a=gd;$f((b=_f,c=ng,b),c.copy(this),_f.workingColorSpace,a);return Math.round(p(ng.r*255,0,255))*65536+Math.round(p(ng.g*255,0,255))*256+Math.round(p(ng.b*255,0,255))}getHexString(a=void 0){if(a===void 0)a=gd;return("000000"+this.getHex(a).toString(16)).slice(-6)}getHSL(a,b=void 0){let g,h;if(b===void 0)b=_f.workingColorSpace;$f((g=_f,h=ng,g),h.copy(this),_f.workingColorSpace,b);let i=ng.r,j=ng.g,k=ng.b,c=Math.max(Math.max(i,j),k),d=Math.min(Math.min(i,j),k),e=0/0,f,l=(d+c)/2;if(d==c){e=0;f=0}else{let a=c-d;f=l<=.5?a/(c+d):a/(2-c-d);if(c==i)e=(j-k)/a+(j<k?6:0);else if(c==j)e=(k-i)/a+2;else if(c==k)e=(i-j)/a+4;e=e/6}a.h=e;a.s=f;a.l=l;return a}getRGB(a,b=void 0){let c,d;if(b===void 0)b=_f.workingColorSpace;$f((c=_f,d=ng,c),d.copy(this),_f.workingColorSpace,b);a.r=ng.r;a.g=ng.g;a.b=ng.b;return a}getStyle(a=void 0){let b,c;if(a===void 0)a=gd;$f((b=_f,c=ng,b),c.copy(this),_f.workingColorSpace,a);let d=ng.r,e=ng.g,f=ng.b;return a!==gd?"color("+a+" "+d.toFixed(3)+" "+e.toFixed(3)+" "+f.toFixed(3)+")":"rgb("+Math.round(d*255)+","+Math.round(e*255)+","+Math.round(f*255)+")"}offsetHSL(a,b,c){this.getHSL(gg);return this.setHSL(gg.h+a,gg.s+b,gg.l+c)}add(a){this.r=this.r+a.r;this.g=this.g+a.g;this.b=this.b+a.b;return this}addColors(a,b){this.r=a.r+b.r;this.g=a.g+b.g;this.b=a.b+b.b;return this}addScalar(a){this.r=this.r+a;this.g=this.g+a;this.b=this.b+a;return this}sub(a){this.r=Math.max(0,this.r-a.r);this.g=Math.max(0,this.g-a.g);this.b=Math.max(0,this.b-a.b);return this}multiply(a){this.r=this.r*a.r;this.g=this.g*a.g;this.b=this.b*a.b;return this}multiplyScalar(a){this.r=this.r*a;this.g=this.g*a;this.b=this.b*a;return this}lerp(a,b){this.r=this.r+(a.r-this.r)*b;this.g=this.g+(a.g-this.g)*b;this.b=this.b+(a.b-this.b)*b;return this}lerpColors(a,b,c){this.r=a.r+(b.r-a.r)*c;this.g=a.g+(b.g-a.g)*c;this.b=a.b+(b.b-a.b)*c;return this}lerpHSL(a,b){this.getHSL(gg);a.getHSL(hg);let c=t(gg.h,hg.h,b),d=t(gg.s,hg.s,b),e=t(gg.l,hg.l,b);this.setHSL(c,d,e);return this}setFromVector3(a){this.r=a.x;this.g=a.y;this.b=a.z;return this}applyMatrix3(a){let c=this.r,d=this.g,e=this.b,b=a.elements;this.r=b[0]*c+b[3]*d+b[6]*e;this.g=b[1]*c+b[4]*d+b[7]*e;this.b=b[2]*c+b[5]*d+b[8]*e;return this}equals(a){return a.r==this.r&&a.g==this.g&&a.b==this.b}fromArray(a,b=0){this.r=a[b];this.g=a[b+1];this.b=a[b+2];return this}toArray(a=[],b=0){a[b]=this.r;a[b+1]=this.g;a[b+2]=this.b;return a}fromBufferAttribute(a,b){this.r=a.getX(b);this.g=a.getY(b);this.b=a.getZ(b);return this}toJSON(){return this.getHex()}},eg=function*(a){yield a.r;yield a.g;yield a.b},og=class EventDispatcher{addEventListener(a,b){let c=this;if(c._listeners===void 0)c._listeners={};let d=c._listeners;if(d[a]===void 0)d[a]=[];if(d[a].indexOf(b)===-1)d[a].push(b)}hasEventListener(a,b){let c=this._listeners;return c===void 0?!1:c[a]!==void 0&&c[a].indexOf(b)!==-1}removeEventListener(a,b){let c=this._listeners;if(c===void 0)return;let d=c[a];if(d!==void 0){let a=d.indexOf(b);if(a!==-1)d.splice(a,1)}}dispatchEvent(a){let b=this,c=b._listeners;if(c===void 0)return;let d=c[a.type];if(d!==void 0){a.target=b;let c=d.slice(0),e=c.length;for(let d=0;d<e;++d)c[d].call(b,a);a.target=null}}},pg=class Layers{constructor(){this.mask=1}set(a){let b=+(1<<a);this.mask=b<0?b+4294967296:b}enable(a){this.mask=+(this.mask|0|1<<a)}enableAll(){this.mask=-1}toggle(a){this.mask=+((this.mask|0)^1<<a)}disable(a){this.mask=+((this.mask|0)&~(1<<a))}disableAll(){this.mask=0}test(a){return((this.mask|0)&(a.mask|0))!=0}isEnabled(a){return((this.mask|0)&1<<a)!=0}},qg=class Timer{constructor(){this._previousTime=0;this._currentTime=0;this._startTime=performance.now();this._delta=0;this._elapsed=0;this._timescale=1;this._document=null;this._pageVisibilityHandler=null}connect(a){this._document=a;if(a.hidden!==void 0){this._pageVisibilityHandler=rg.bind(this);a.addEventListener("visibilitychange",this._pageVisibilityHandler,!1)}}disconnect(){if(this._pageVisibilityHandler!==null){this._document.removeEventListener("visibilitychange",this._pageVisibilityHandler);this._pageVisibilityHandler=null}this._document=null}getDelta(){return this._delta/1e3}getElapsed(){return this._elapsed/1e3}getTimescale(){return this._timescale}setTimescale(a){this._timescale=a;return this}reset(){this._currentTime=performance.now()-this._startTime;return this}dispose(){this.disconnect()}update(a){if(this._pageVisibilityHandler!==null&&this._document.hidden===!0)this._delta=0;else{this._previousTime=this._currentTime;let b;if(a!==void 0)b=a;else b=performance.now();this._currentTime=b-this._startTime;this._delta=(this._currentTime-this._previousTime)*this._timescale;this._elapsed=this._elapsed+this._delta}return this}},sg=class Clock{constructor(a=!0){this.autoStart=a;this.startTime=0;this.oldTime=0;this.elapsedTime=0;this.running=!1;warn("Clock: This module has been deprecated. Please use THREE.Timer instead.")}start(){this.startTime=performance.now();this.oldTime=this.startTime;this.elapsedTime=0;this.running=!0}stop(){this.getElapsedTime();this.running=!1;this.autoStart=!1}getElapsedTime(){this.getDelta();return this.elapsedTime}getDelta(){let a=0;if(this.autoStart&&!this.running){this.start();return 0}if(this.running){let b=performance.now();a=(b-this.oldTime)/1e3;this.oldTime=b;this.elapsedTime=this.elapsedTime+a}return a}},tg=class Uniform{constructor(a){this.value=a}clone(){let a=this.value;return a.clone===void 0?new tg(a):new tg(a.clone())}},ug=class UniformsGroup extends og{constructor(){super();this.isUniformsGroup=!0;d(this,"id",vg);++vg;this.name="";this.usage=35044;this.uniforms=[]}add(a){this.uniforms.push(a);return this}remove(a){let c=this.uniforms,b=c.indexOf(a);if(b!==-1)c.splice(b,1);return this}setName(a){this.name=a;return this}setUsage(a){this.usage=a;return this}dispose(){this.dispatchEvent({type:"dispose"})}copy(a){let b=this;b.name=a.name;b.usage=a.usage;let d=a.uniforms,e=b.uniforms;e.length=0;let f=d.length;for(let a=0;a<f;++a){let b=d[a];if(Array.isArray(b))e.push(b.map(a=>a.clone()));else e.push(b.clone())}return this}clone(){let a=this;return new a.constructor().copy(a)}},wg=(a,c,d)=>{Object.defineProperty(d,"name",{value:c,configurable:!0});b(a,c,d)},xg=class DataUtils{},Ug=(a,b,c)=>{for(let d=0;d<b;++d){let b=a.getX(d),e=a.getY(d),f=a.getZ(d),g=c.elements,i=g[0]*b+g[3]*e+g[6]*f,j=g[1]*b+g[4]*e+g[7]*f,k=g[2]*b+g[5]*e+g[8]*f,h=Math.sqrt(i*i+j*j+k*k),l=1/(h==0||h!=h?1:h);a.setXYZ(d,i*l,j*l,k*l)}},Vg=(a,b,c)=>{for(let d=0;d<b;++d){let b=a.getX(d),e=a.getY(d),f=a.getZ(d),g=c.elements,i=g[0]*b+g[4]*e+g[8]*f,j=g[1]*b+g[5]*e+g[9]*f,k=g[2]*b+g[6]*e+g[10]*f,h=Math.sqrt(i*i+j*j+k*k),l=1/(h==0||h!=h?1:h);a.setXYZ(d,i*l,j*l,k*l)}},Kg=class BufferAttribute{constructor(a,b,c=!1){if(Array.isArray(a))throw new TypeError("THREE.BufferAttribute: array should be a Typed Array.");this.isBufferAttribute=!0;let e=ch;++ch;this.name="";this.array=a;this.itemSize=b;this.count=a!==void 0?a.length/b:0;this.normalized=c;this.usage=35044;this.updateRanges=[];this.gpuType=1015;this.version=0;this._normalizationScale=a!==void 0?I(a):void 0;d(this,"id",e)}onUploadCallback(){}setUsage(a){this.usage=a;return this}addUpdateRange(a,b){this.updateRanges.push({start:a,count:b})}clearUpdateRanges(){this.updateRanges.length=0}copy(a){this.name=a.name;this.array=new a.array.constructor(a.array);this.itemSize=a.itemSize;this.count=a.count;this.normalized=a.normalized;this.usage=a.usage;this.gpuType=a.gpuType;this._normalizationScale=a._normalizationScale;return this}copyAt(a,b,c){a=a*this.itemSize;c=c*b.itemSize;let d=this.itemSize;for(let e=0;e<d;++e)this.array[a+e]=b.array[c+e];return this}copyArray(a){this.array.set(a);return this}applyMatrix3(a){let b=this;if(this.itemSize==2){let c=this.count;for(let d=0;d<c;++d){let c=b.getX(d),e=b.getY(d),f=a.elements;b.setXY(d,f[0]*c+f[3]*e+f[6],f[1]*c+f[4]*e+f[7])}}else if(this.itemSize==3){let c=this.count;for(let d=0;d<c;++d){let c=b.getX(d),e=b.getY(d),f=b.getZ(d),g=a.elements;b.setXYZ(d,g[0]*c+g[3]*e+g[6]*f,g[1]*c+g[4]*e+g[7]*f,g[2]*c+g[5]*e+g[8]*f)}}return this}applyMatrix4(a){let b=this,c=a.elements,d=this.count;for(let a=0;a<d;++a){let d=b.getX(a),e=b.getY(a),f=b.getZ(a),g=1/(c[3]*d+c[7]*e+c[11]*f+c[15]);b.setXYZ(a,(c[0]*d+c[4]*e+c[8]*f+c[12])*g,(c[1]*d+c[5]*e+c[9]*f+c[13])*g,(c[2]*d+c[6]*e+c[10]*f+c[14])*g)}return this}applyNormalMatrix(a){Ug(this,this.count,a);return this}transformDirection(a){Vg(this,this.count,a);return this}set(a,b=0){this.array.set(a,b);return this}getComponent(a,b){let c=this.array[a*this.itemSize+b];if(this.normalized)c=this._denormalize(c);return c}setComponent(a,b,c){if(this.normalized)c=this._normalize(c);this.array[a*this.itemSize+b]=c;return this}getX(a){let b=this.array[a*this.itemSize];if(this.normalized)b=this._denormalize(b);return b}setX(a,b){if(this.normalized)b=this._normalize(b);this.array[a*this.itemSize]=b;return this}getY(a){let b=this.array[a*this.itemSize+1];if(this.normalized)b=this._denormalize(b);return b}setY(a,b){if(this.normalized)b=this._normalize(b);this.array[a*this.itemSize+1]=b;return this}getZ(a){let b=this.array[a*this.itemSize+2];if(this.normalized)b=this._denormalize(b);return b}setZ(a,b){if(this.normalized)b=this._normalize(b);this.array[a*this.itemSize+2]=b;return this}getW(a){let b=this.array[a*this.itemSize+3];if(this.normalized)b=this._denormalize(b);return b}setW(a,b){if(this.normalized)b=this._normalize(b);this.array[a*this.itemSize+3]=b;return this}setXY(a,b,c){a=a*this.itemSize;if(this.normalized){b=this._normalize(b);c=this._normalize(c)}let d=this.array;d[a]=b;d[a+1]=c;return this}setXYZ(a,b,c,d){a=a*this.itemSize;if(this.normalized){b=this._normalize(b);c=this._normalize(c);d=this._normalize(d)}let e=this.array;e[a]=b;e[a+1]=c;e[a+2]=d;return this}setXYZW(a,b,c,d,e){a=a*this.itemSize;if(this.normalized){b=this._normalize(b);c=this._normalize(c);d=this._normalize(d);e=this._normalize(e)}let f=this.array;f[a]=b;f[a+1]=c;f[a+2]=d;f[a+3]=e;return this}onUpload(a){this.onUploadCallback=a;return this}clone(){let c,d,a=this,b=a.constructor;return new ((c=this.array,d=this.itemSize,b))(c,d).copy(a)}toJSON(){return{itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized,name:this.name,usage:this.usage,gpuType:this.gpuType}}dispose(){this.dispatchEvent({type:"dispose"})}_denormalize(a){let b=this._normalizationScale;return b!==void 0?Math.max(a/b,-1):J(a,this.array)}_normalize(a){let b=this._normalizationScale;return b!==void 0?Math.round(a*b):K(a,this.array)}},Lg=class Int8BufferAttribute extends Kg{constructor(a,b,c){super(new Wg(a),b,c)}},Mg=class Uint8BufferAttribute extends Kg{constructor(a,b,c){super(new Xg(a),b,c)}},Ng=class Uint8ClampedBufferAttribute extends Kg{constructor(a,b,c){super(new Yg(a),b,c)}},Og=class Int16BufferAttribute extends Kg{constructor(a,b,c){super(new Zg(a),b,c)}},Pg=class Uint16BufferAttribute extends Kg{constructor(a,b,c){super(new $g(a),b,c)}},Qg=class Int32BufferAttribute extends Kg{constructor(a,b,c){super(new _g(a),b,c)}},Rg=class Uint32BufferAttribute extends Kg{constructor(a,b,c){super(new ah(a),b,c)}},Sg=class Float16BufferAttribute extends Kg{constructor(a,b,c){super(new $g(a),b,c);this.isFloat16BufferAttribute=!0}getX(a){let b=Hg(this.array[a*this.itemSize]);if(this.normalized)b=J(b,this.array);return b}setX(a,b){if(this.normalized)b=K(b,this.array);this.array[a*this.itemSize]=Gg(b);return this}getY(a){let b=Hg(this.array[a*this.itemSize+1]);if(this.normalized)b=J(b,this.array);return b}setY(a,b){if(this.normalized)b=K(b,this.array);this.array[a*this.itemSize+1]=Gg(b);return this}getZ(a){let b=Hg(this.array[a*this.itemSize+2]);if(this.normalized)b=J(b,this.array);return b}setZ(a,b){if(this.normalized)b=K(b,this.array);this.array[a*this.itemSize+2]=Gg(b);return this}getW(a){let b=Hg(this.array[a*this.itemSize+3]);if(this.normalized)b=J(b,this.array);return b}setW(a,b){if(this.normalized)b=K(b,this.array);this.array[a*this.itemSize+3]=Gg(b);return this}setXY(a,b,c){a=a*this.itemSize;if(this.normalized){b=K(b,this.array);c=K(c,this.array)}this.array[a]=Gg(b);this.array[a+1]=Gg(c);return this}setXYZ(a,b,c,d){a=a*this.itemSize;if(this.normalized){b=K(b,this.array);c=K(c,this.array);d=K(d,this.array)}this.array[a]=Gg(b);this.array[a+1]=Gg(c);this.array[a+2]=Gg(d);return this}setXYZW(a,b,c,d,e){a=a*this.itemSize;if(this.normalized){b=K(b,this.array);c=K(c,this.array);d=K(d,this.array);e=K(e,this.array)}this.array[a]=Gg(b);this.array[a+1]=Gg(c);this.array[a+2]=Gg(d);this.array[a+3]=Gg(e);return this}},Tg=class Float32BufferAttribute extends Kg{constructor(a,b,c){super(new bh(a),b,c)}},fh=class InstancedBufferAttribute extends Kg{constructor(a,b,c,d=1){super(a,b,c);this.isInstancedBufferAttribute=!0;this.meshPerAttribute=d}copy(a){Kg.prototype.copy.call(this,a);this.meshPerAttribute=a.meshPerAttribute;return this}toJSON(){let a=Kg.prototype.toJSON.call(this);a.meshPerAttribute=this.meshPerAttribute;a.isInstancedBufferAttribute=!0;return a}},gh=class GLBufferAttribute{constructor(a,b,c,d,e,f=!1){this.isGLBufferAttribute=!0;this.name="";this.buffer=a;this.type=b;this.itemSize=c;this.elementSize=d;this.count=e;this.normalized=f;this.version=0}setBuffer(a){this.buffer=a;return this}setType(a,b){this.type=a;this.elementSize=b;return this}setItemSize(a){this.itemSize=a;return this}setCount(a){this.count=a;return this}},ih=class InterleavedBuffer{constructor(a,b){this.isInterleavedBuffer=!0;this.array=a;this.stride=b;this.count=a!==void 0?a.length/b:0;this.usage=35044;this.updateRanges=[];this.version=0;this.uuid=o()}onUploadCallback(){}setUsage(a){this.usage=a;return this}addUpdateRange(a,b){this.updateRanges.push({start:a,count:b})}clearUpdateRanges(){this.updateRanges.length=0}copy(a){let b=a.array;this.array=new b.constructor(b);this.count=a.count;this.stride=a.stride;this.usage=a.usage;return this}copyAt(a,b,c){a=a*this.stride;c=c*b.stride;let d=b.array,e=this.stride;for(let b=0;b<e;++b)this.array[a+b]=d[c+b];return this}set(a,b=0){this.array.set(a,b);return this}clone(a){let g;if(a.arrayBuffers===void 0)a.arrayBuffers={};let b=jh(this.array);if(a.arrayBuffers[b]===void 0)a.arrayBuffers[b]=this.array.slice(0).buffer;let f=this.array.constructor,c=new ((g=a.arrayBuffers[b],f))(g),e=new this.constructor(c,this.stride);e.setUsage(this.usage);return e}onUpload(a){this.onUploadCallback=a;return this}toJSON(a){if(a.arrayBuffers===void 0)a.arrayBuffers={};let b=jh(this.array);if(a.arrayBuffers[b]===void 0)a.arrayBuffers[b]=Array.from(new kh(this.array.slice(0).buffer));return{uuid:this.uuid,buffer:b,type:this.array.constructor.name,stride:this.stride,usage:this.usage}}},jh=a=>{let b=a.buffer;if(b._uuid===void 0)b._uuid=o();if(a.byteOffset===0&&a.byteLength===b.byteLength)return b._uuid;return b._uuid+":"+a.byteOffset+":"+a.byteLength},lh=class InstancedInterleavedBuffer extends ih{constructor(a,b,c=1){super(a,b);this.isInstancedInterleavedBuffer=!0;this.meshPerAttribute=c}copy(a){ih.prototype.copy.call(this,a);this.meshPerAttribute=a.meshPerAttribute;return this}clone(a){let b=ih.prototype.clone.call(this,a);b.meshPerAttribute=this.meshPerAttribute;return b}toJSON(a){let b=ih.prototype.toJSON.call(this,a);b.isInstancedInterleavedBuffer=!0;b.meshPerAttribute=this.meshPerAttribute;return b}},mh=class InterleavedBufferAttribute{constructor(a,b,c,d=!1){this.isInterleavedBufferAttribute=!0;this.name="";this.data=a;this.itemSize=b;this.offset=c;this.normalized=d;this._normalizationScale=a!==void 0?I(a.array):void 0}applyMatrix4(a){let b=this,c=a.elements,d=this.data.count;for(let a=0;a<d;++a){let d=b.getX(a),e=b.getY(a),f=b.getZ(a),g=1/(c[3]*d+c[7]*e+c[11]*f+c[15]);b.setXYZ(a,(c[0]*d+c[4]*e+c[8]*f+c[12])*g,(c[1]*d+c[5]*e+c[9]*f+c[13])*g,(c[2]*d+c[6]*e+c[10]*f+c[14])*g)}return this}applyNormalMatrix(a){Ug(this,this.count,a);return this}transformDirection(a){Vg(this,this.count,a);return this}getComponent(a,b){let d=this.data,c=d.array[a*d.stride+this.offset+b];if(this.normalized)c=this._denormalize(c);return c}setComponent(a,b,c){if(this.normalized)c=this._normalize(c);let d=this.data;d.array[a*d.stride+this.offset+b]=c;return this}setX(a,b){if(this.normalized)b=this._normalize(b);let c=this.data;c.array[a*c.stride+this.offset]=b;return this}setY(a,b){if(this.normalized)b=this._normalize(b);let c=this.data;c.array[a*c.stride+this.offset+1]=b;return this}setZ(a,b){if(this.normalized)b=this._normalize(b);let c=this.data;c.array[a*c.stride+this.offset+2]=b;return this}setW(a,b){if(this.normalized)b=this._normalize(b);let c=this.data;c.array[a*c.stride+this.offset+3]=b;return this}getX(a){let c=this.data,b=c.array[a*c.stride+this.offset];if(this.normalized)b=this._denormalize(b);return b}getY(a){let c=this.data,b=c.array[a*c.stride+this.offset+1];if(this.normalized)b=this._denormalize(b);return b}getZ(a){let c=this.data,b=c.array[a*c.stride+this.offset+2];if(this.normalized)b=this._denormalize(b);return b}getW(a){let c=this.data,b=c.array[a*c.stride+this.offset+3];if(this.normalized)b=this._denormalize(b);return b}setXY(a,b,c){let d=this.data,e=a*d.stride+this.offset;if(this.normalized){b=this._normalize(b);c=this._normalize(c)}let f=d.array;f[e]=b;f[e+1]=c;return this}setXYZ(a,b,c,d){let e=this.data,f=a*e.stride+this.offset;if(this.normalized){b=this._normalize(b);c=this._normalize(c);d=this._normalize(d)}let g=e.array;g[f]=b;g[f+1]=c;g[f+2]=d;return this}setXYZW(a,b,c,d,e){let f=this.data,g=a*f.stride+this.offset;if(this.normalized){b=this._normalize(b);c=this._normalize(c);d=this._normalize(d);e=this._normalize(e)}let h=f.array;h[g]=b;h[g+1]=c;h[g+2]=d;h[g+3]=e;return this}clone(a){let b=this;if(a===void 0){log("InterleavedBufferAttribute.clone(): Cloning an interleaved buffer attribute will de-interleave buffer data.");let a=nh(this);return new Kg(new b.array.constructor(a),this.itemSize,this.normalized)}else{if(a.interleavedBuffers===void 0)a.interleavedBuffers={};let b=this.data;if(a.interleavedBuffers[b.uuid]===void 0)a.interleavedBuffers[b.uuid]=b.clone(a);return new mh(a.interleavedBuffers[this.data.uuid],this.itemSize,this.offset,this.normalized)}}toJSON(a){let b=this;if(a===void 0){log("InterleavedBufferAttribute.toJSON(): Serializing an interleaved buffer attribute will de-interleave buffer data.");let a=nh(this);return{itemSize:this.itemSize,type:b.array.constructor.name,array:a,normalized:this.normalized}}else{if(a.interleavedBuffers===void 0)a.interleavedBuffers={};let b=this.data;if(a.interleavedBuffers[b.uuid]===void 0)a.interleavedBuffers[b.uuid]=b.toJSON(a);return{isInterleavedBufferAttribute:!0,itemSize:this.itemSize,data:this.data.uuid,offset:this.offset,normalized:this.normalized}}}_denormalize(a){let b=this._normalizationScale;return b!==void 0?Math.max(a/b,-1):J(a,this.data.array)}_normalize(a){let b=this._normalizationScale;return b!==void 0?Math.round(a*b):K(a,this.data.array)}},nh=a=>{let c=[];for(let b=0;b<a.count;++b){let d=b*a.data.stride+a.offset;for(let b=0;b<a.itemSize;++b)c.push(a.data.array[d+b])}return c},ph=a=>{try{let b=a.slice(a.indexOf(":")+1);return new URL(b).protocol==="blob:"}catch{return!1}},qh=(a,b)=>{Object.defineProperty(a,"name",{value:b,configurable:!0})},th=class LoadingManager{constructor(a,b,c){this.onStart=void 0;this.onLoad=a;this.onProgress=b;this.onError=c;this._abortController=null;let d=this,e=!1,f=0,g=0,h,i=[];d.itemStart=a=>{++g;if(e===!1)if(d.onStart!==void 0)d.onStart(a,f,g);e=!0};d.itemEnd=a=>{++f;if(d.onProgress!==void 0)d.onProgress(a,f,g);if(f==g){e=!1;if(d.onLoad!==void 0)d.onLoad()}};d.itemError=a=>{if(d.onError!==void 0)d.onError(a)};d.resolveURL=a=>{let b=a.normalize("NFC");return h?h(b):b};d.setURLModifier=function(a){h=a;return this};d.addHandler=function(a,b){i.push(a,b);return this};d.removeHandler=function(a){let b=i.indexOf(a);if(b!==-1)i.splice(b,2);return this};d.getHandler=a=>{let b=i.length;for(let c=0;c<b;c=c+2){let b=i[c],d=i[c+1];if(b.global)b.lastIndex=0;if(b.test(a))return d}return null};d.abort=function(){this.abortController.abort();this._abortController=null;return this}}},vh=class Loader{constructor(a){this.manager=a!==void 0?a:uh;this.crossOrigin="anonymous";this.withCredentials=!1;this.path="";this.resourcePath="";this.requestHeader={};this.priority="auto";this.cache="default";let b=this,c=globalThis.__THREE_DEVTOOLS__;if(c!==void 0)c.dispatchEvent(new CustomEvent("observe",{detail:b}))}loadAsync(a,b){let c=this;return new Promise((d,e)=>{c.load(a,d,b,e)})}setCrossOrigin(a){this.crossOrigin=a;return this}setWithCredentials(a){this.withCredentials=a;return this}setPath(a){this.path=a;return this}setResourcePath(a){this.resourcePath=a;return this}setRequestHeader(a){this.requestHeader=a;return this}setPriority(a){this.priority=a;return this}setCache(a){this.cache=a;return this}},yh=function(a){let b=a.lastIndexOf("/");if(b===-1)return"./";return a.slice(0,b+1)},zh=function(a,b){if(typeof a!="string"||a==="")return"";let c=b;if(Bh.test(c)&&Ch.test(a))c=c.replace(Dh,"$1");return Eh.test(a)?a:Fh.test(a)?a:Gh.test(a)?a:c+a},xh=class LoaderUtils{},Ah=(a,c,d)=>{Object.defineProperty(d,"name",{value:c,configurable:!0});b(a,c,d)},Hh=class HttpError extends Error{constructor(a,b){super(a);this.response=null;this.response=b}},Ih=class FileLoader extends vh{constructor(a){super(a);this.mimeType="";this.responseType="";this._abortController=new AbortController}load(a,b,c,d){let e=this,f=a;if(f===void 0)f="";if(this.path!==void 0)f=this.path+f;f=this.manager.resolveURL(f);let g=rh.get("file:"+f),h;if(g!==void 0){e.manager.itemStart(f);setTimeout(()=>{if(b)b(g);e.manager.itemEnd(f)},0);return}if(Lh[f]!==void 0){Lh[f].push({onLoad:b,onProgress:c,onError:d});return}Lh[f]=[];Lh[f].push({onLoad:b,onProgress:c,onError:d});if(typeof AbortSignal.any=="function")h=AbortSignal.any([this._abortController.signal,this.manager.abortController.signal]);else h=this._abortController.signal;let i="same-origin";if(this.withCredentials)i="include";let j=new Request(f,{headers:new Headers(this.requestHeader),credentials:i,priority:this.priority,cache:this.cache,signal:h}),k=this.mimeType,l=this.responseType;fetch(j).then(a=>{if(a.status===200||a.status===0){if(a.status===0)warn("FileLoader: HTTP Status 0 received.");if((()=>{try{return typeof ReadableStream=="undefined"}catch{return!0}})()||a.body===void 0||a.body.getReader===void 0)return a;let b=Lh[f],c=a.body.getReader(),h=a.headers.get("X-File-Size")||a.headers.get("Content-Length"),i=h?parseInt(h):0,e=i!=0,g=new ReadableStream({start:function(a){let d=0,f=()=>{};f=()=>{c.read().then(c=>{let g=c.done,h=c.value;if(g)a.close();else{d=d+h.byteLength;let c=new ProgressEvent("progress",{lengthComputable:e,loaded:d,total:i}),g=b.length;for(let a=0;a<g;++a){let d=b[a];if(d.onProgress)d.onProgress(c)}a.enqueue(h);f()}},b=>{a.error(b)})};f()}});return new Response(g)}throw new Hh("fetch for \""+a.url+"\" responded with "+a.status+": "+a.statusText,a)}).then(a=>{if(l==="arraybuffer")return a.arrayBuffer();if(l==="blob")return a.blob();if(l==="document")return a.text().then(a=>new DOMParser().parseFromString(a,k));if(l==="json")return a.json();if(k==="")return a.text();let b=Mh.exec(k),c;if(b&&b[1])c=b[1].toLowerCase();let d=new TextDecoder(c);return a.arrayBuffer().then(a=>d.decode(a))}).then(a=>{rh.add("file:"+f,a);let b=Lh[f];delete Lh[f];let c=b.length;for(let d=0;d<c;++d){let c=b[d];if(c.onLoad)c.onLoad(a)}}).catch(a=>{let b=Lh[f];if(b===void 0){e.manager.itemError(f);throw a}delete Lh[f];let c=b.length;for(let d=0;d<c;++d){let c=b[d];if(c.onError)c.onError(a)}e.manager.itemError(f)}).finally(()=>{e.manager.itemEnd(f)});e.manager.itemStart(f)}setResponseType(a){this.responseType=a;return this}setMimeType(a){this.mimeType=a;return this}abort(){this._abortController.abort();this._abortController=new AbortController;return this}},Kh=a=>{let b=new Ih(a.manager);b.priority=a.priority;b.cache=a.cache;b.path=a.path;b.requestHeader=a.requestHeader;b.withCredentials=a.withCredentials;return b},Nh=class ImageLoader extends vh{constructor(a){super(a)}load(a,b,c,d){let e=a;if(this.path!==void 0)e=this.path+e;e=this.manager.resolveURL(e);let f=this,g=rh.get("image:"+e);if(g!==void 0){if(g.complete===!0){f.manager.itemStart(e);setTimeout(()=>{if(b)b(g);f.manager.itemEnd(e)},0)}else{let a=Oh.get(g);if(a===void 0){a=[];Oh.set(g,a)}a.push({onLoad:b,onError:d})}return g}let h=k("img"),i,j,l=()=>{h.removeEventListener("load",i,!1);h.removeEventListener("error",j,!1)};i=function(){l();if(b)b(this);let a=Oh.get(this)||[];for(let b=0;b<a.length;++b){let c=a[b];if(c.onLoad)c.onLoad(this)}Oh.delete(this);f.manager.itemEnd(e)};j=function(a){l();if(d)d(a);rh.remove("image:"+e);let b=Oh.get(this)||[];for(let c=0;c<b.length;++c){let d=b[c];if(d.onError)d.onError(a)}Oh.delete(this);f.manager.itemError(e);f.manager.itemEnd(e)};h.addEventListener("load",i,!1);h.addEventListener("error",j,!1);if(e.slice(0,5)!=="data:")if(this.crossOrigin!==void 0)h.crossOrigin=this.crossOrigin;rh.add("image:"+e,h);f.manager.itemStart(e);h.fetchPriority=this.priority;h.src=e;return h}},Qh=()=>{if(Sh===void 0)Sh=new ((window.AudioContext||window.webkitAudioContext));return Sh},Ph=class AudioContext{},Rh=(a,c,d)=>{Object.defineProperty(d,"name",{value:c,configurable:!0});b(a,c,d)},Th=class AudioLoader extends vh{constructor(a){super(a)}load(a,b,c,d){let e=this,f=Kh(this);f.setResponseType("arraybuffer");let g=b=>{if(d)d(b);else error(b);e.manager.itemError(a)};f.load(a,c=>{try{let d=c.slice(0),f=Qh(),h=a+"#decode";e.manager.itemStart(h);f.decodeAudioData(d,a=>{b(a);e.manager.itemEnd(h)}).catch(a=>{g(a);e.manager.itemEnd(h)})}catch(a){g(a)}},c,d)}},Uh=class ImageBitmapLoader extends vh{constructor(a){super(a);this.isImageBitmapLoader=!0;if(typeof globalThis.createImageBitmap=="undefined")warn("ImageBitmapLoader: createImageBitmap() not supported.");if(typeof globalThis.fetch=="undefined")warn("ImageBitmapLoader: fetch() not supported.");this.options={premultiplyAlpha:"none"};this._abortController=new AbortController}setOptions(a){this.options=a;return this}load(a,b,c,d){let e=a;if(e===void 0)e="";if(this.path!==void 0)e=this.path+e;e=this.manager.resolveURL(e);let f=this,g=rh.get(`image-bitmap:${e}`);if(g!==void 0){f.manager.itemStart(e);return g.then?(g.then(a=>{if(Vh.has(g)===!0){if(d)d(Vh.get(g));f.manager.itemError(e)}else if(b)b(a);f.manager.itemEnd(e)}),void 0):(setTimeout(()=>{if(b)b(g);f.manager.itemEnd(e)},0),void 0)}let i={},h;if(this.withCredentials||this.crossOrigin!=="anonymous")i.credentials="include";else i.credentials="same-origin";i.headers=this.requestHeader;i.priority=this.priority;i.cache=this.cache;if(typeof AbortSignal.any=="function")i.signal=AbortSignal.any([this._abortController.signal,this.manager.abortController.signal]);else i.signal=this._abortController.signal;h=fetch(e,i).then(a=>a.blob()).then(a=>createImageBitmap(a,Object.assign({},f.options,{colorSpaceConversion:"none"}))).then(a=>{rh.add(`image-bitmap:${e}`,a);if(b)b(a);f.manager.itemEnd(e);return a}).catch(a=>{if(d)d(a);Vh.set(h,a);rh.remove(`image-bitmap:${e}`);f.manager.itemError(e);f.manager.itemEnd(e)});rh.add(`image-bitmap:${e}`,h);f.manager.itemStart(e)}abort(){this._abortController.abort();this._abortController=new AbortController;return this}},Xh=(a,b)=>!a||a.constructor===b?a:typeof b.BYTES_PER_ELEMENT=="number"?new b(a):bi.call(a),Yh=a=>a!==void 0&&a.inTangents!==void 0&&a.outTangents!==void 0,Zh=a=>{let c=a.length,b=new Array(c);for(let a=0;a!=c;++a)b[a]=a;b.sort((b,c)=>a[b]-a[c]);return b},$h=(a,b,c)=>{let d=a.length,e=new a.constructor(d),h=0;for(let f=0;h!=d;++f){let d=c[f]*b;for(let c=0;c!=b;++c){e[h]=a[d+c];++h}}return e},_h=(a,b,c,d)=>{let e=1,f=a[0];while(f!==void 0&&f[d]===void 0){f=a[e];++e}if(f===void 0)return;let g=f[d];if(g===void 0)return;if(Array.isArray(g)){while(!0){g=f[d];if(g!==void 0){b.push(f.time);c.push.apply(c,g)}f=a[e];++e;if(f===void 0)break}}else if(g.toArray!==void 0){while(!0){g=f[d];if(g!==void 0){b.push(f.time);g.toArray(c,c.length)}f=a[e];++e;if(f===void 0)break}}else{while(!0){g=f[d];if(g!==void 0){b.push(f.time);c.push(g)}f=a[e];++e;if(f===void 0)break}}},Wh=class AnimationUtils{},ai=(a,c,d)=>{Object.defineProperty(d,"name",{value:c,configurable:!0});b(a,c,d)},di=class KeyframeTrack{constructor(a,b,c,d){this.name=null;this.times=null;this.values=null;if(a===void 0)throw new Error("THREE.KeyframeTrack: track name is undefined");if(b===void 0||b.length===0)throw new Error("THREE.KeyframeTrack: no keyframes in track named "+a);let e=this;this.name=a;this.times=Xh(b,e.TimeBufferType);this.values=Xh(c,e.ValueBufferType);e.setInterpolation(d||e.DefaultInterpolation)}InterpolantFactoryMethodDiscrete(a){return new jf(this.times,this.values,this.getValueSize(),a)}InterpolantFactoryMethodLinear(a){return new hf(this.times,this.values,this.getValueSize(),a)}InterpolantFactoryMethodSmooth(a){return new kf(this.times,this.values,this.getValueSize(),a)}InterpolantFactoryMethodBezier(a){let b=new lf(this.times,this.values,this.getValueSize(),a),c=this.settings;if(c){b.inTangents=c.inTangents;b.outTangents=this.settings.outTangents}return b}setInterpolation(a){let b=this,c;if(a===2300)c=b.InterpolantFactoryMethodDiscrete;else if(a===2301)c=b.InterpolantFactoryMethodLinear;else if(a===2302)c=b.InterpolantFactoryMethodSmooth;else if(a===2303)c=b.InterpolantFactoryMethodBezier;if(c===void 0){let c="unsupported interpolation for "+b.ValueTypeName+" keyframe track named "+b.name;if(b.createInterpolant===void 0)if(a!==b.DefaultInterpolation)b.setInterpolation(b.DefaultInterpolation);else throw new Error(c);warn("KeyframeTrack:",c);return b}b.createInterpolant=c;return b}getInterpolation(){let a=this,b=a.createInterpolant;if(b===a.InterpolantFactoryMethodDiscrete)return 2300;if(b===a.InterpolantFactoryMethodLinear)return 2301;if(b===a.InterpolantFactoryMethodSmooth)return 2302;if(b===a.InterpolantFactoryMethodBezier)return 2303}getValueSize(){return this.values.length/this.times.length}shift(a){let b=this;if(a!==0){let d=this.times,c=d.length;for(let b=0;b!==c;b=b+1)d[b]=d[b]+a;if(Yh(b.settings)){ei(b.settings.inTangents,a);ei(b.settings.outTangents,a)}}return b}scale(a){let b=this;if(a!==1){let d=this.times,c=d.length;for(let b=0;b!==c;b=b+1)d[b]=d[b]*a;if(Yh(b.settings)){fi(b.settings.inTangents,a);fi(b.settings.outTangents,a)}}return b}trim(a,b){let c=this,f=this.times,g=f.length,d=0,e=g-1;while(d!=g&&f[d]<a)++d;while(e!=-1&&f[e]>b)--e;++e;if(d!=0||e!=g){if(d>=e){e=Math.max(e,1);d=e-1}let a=c.getValueSize();this.times=f.slice(d,e);this.values=this.values.slice(d*a,e*a)}return c}validate(){let a=this,b=!0,c=a.getValueSize();if(c-Math.floor(c)!==0){error("KeyframeTrack: Invalid value size in track.",a);b=!1}let f=this.times,g=this.values,d=f.length;if(d===0){error("KeyframeTrack: Track is empty.",a);b=!1}let e=null;for(let c=0;c!==d;c=c+1){let d=f[c];if(typeof d=="number"&&isNaN(d)){error("KeyframeTrack: Time is not a valid number.",a,c,d);b=!1;break}if(e!==null&&e>d){error("KeyframeTrack: Out of order keys.",a,c,d,e);b=!1;break}e=d}if(g!==void 0)if(j(g)){let c=g.length;for(let d=0;d!==c;d=d+1){let c=g[d];if(isNaN(c)){error("KeyframeTrack: Value is not a valid number.",a,d,c);b=!1;break}}}return b}optimize(){let a=this,b=this.times.slice(),c=this.values.slice(),d=a.getValueSize(),e=a.getInterpolation()===2302,g=b.length-1,f=1;for(let a=1;a<g;++a){let g=!1,h=b[a];if(h!==b[a+1]&&(a!=1||h!==b[0]))if(!e){let b=a*d,e=b-d,f=b+d;for(let a=0;a!=d;++a){let d=c[b+a];if(d!==c[e+a]||d!==c[f+a]){g=!0;break}}}else g=!0;if(g){if(a!=f){b[f]=b[a];let e=a*d,g=f*d;for(let a=0;a!=d;++a)c[g+a]=c[e+a]}++f}}if(g>0){b[f]=b[g];let a=g*d,e=f*d;for(let b=0;b!=d;++b)c[e+b]=c[a+b];++f}if(f!=b.length){this.times=b.slice(0,f);this.values=c.slice(0,f*d)}else{this.times=b;this.values=c}return a}clone(){let f,a=this,b=this.times.slice(),c=this.values.slice(),e=a.constructor,d=new ((f=this.name,e))(f,b,c);d.createInterpolant=a.createInterpolant;if(Yh(a.settings))d.settings={inTangents:a.settings.inTangents.slice(),outTangents:a.settings.outTangents.slice()};return d}},ei=(a,b)=>{let c=a.length;for(let d=0;d!==c;d=d+2)a[d]=a[d]+b},fi=(a,b)=>{let c=a.length;for(let d=0;d!==c;d=d+2)a[d]=a[d]*b},ji=class BooleanKeyframeTrack extends di{constructor(a,b,c){super(a,b,c,void 0)}},li=class ColorKeyframeTrack extends di{constructor(a,b,c,d){super(a,b,c,d)}},mi=class NumberKeyframeTrack extends di{constructor(a,b,c,d){super(a,b,c,d)}},ni=class QuaternionKeyframeTrack extends di{constructor(a,b,c,d){super(a,b,c,d)}},qi=class StringKeyframeTrack extends di{constructor(a,b,c){super(a,b,c,void 0)}},si=class VectorKeyframeTrack extends di{constructor(a,b,c,d){super(a,b,c,d)}},ti=class AnimationClip{constructor(a="",b=-1,c=[],d=2500){this.name=a;this.tracks=c;this.duration=b;this.blendMode=d;this.uuid=o();this.userData={};if(this.duration<0)this.resetDuration()}resetDuration(){let b=this.tracks,a=0,c=b.length;for(let b=0;b!=c;++b){let c=this.tracks[b];a=Math.max(a,c.times[c.times.length-1])}this.duration=a;return this}trim(){for(let a=0;a<this.tracks.length;++a)this.tracks[a].trim(0,this.duration);return this}validate(){let a=!0;for(let b=0;b<this.tracks.length;++b)a=a&&this.tracks[b].validate();return a}optimize(){for(let a=0;a<this.tracks.length;++a)this.tracks[a].optimize();return this}clone(){let a=[];for(let b=0;b<this.tracks.length;++b)a.push(this.tracks[b].clone());let c=new this.constructor(this.name,this.duration,a,this.blendMode);c.userData=JSON.parse(JSON.stringify(this.userData));return c}toJSON(){let a=this;return a.constructor.toJSON(a)}},vi=a=>{if(a.type===void 0)throw new Error("THREE.KeyframeTrack: track type undefined, can not parse");let b=(a=>{let b=a.toLowerCase();if(b==="scalar"||b==="double"||b==="float"||b==="number"||b==="integer")return mi;if(b==="vector"||b==="vector2"||b==="vector3"||b==="vector4")return si;if(b==="color")return li;if(b==="quaternion")return ni;if(b==="bool"||b==="boolean")return ji;if(b==="string")return qi;throw new Error("THREE.KeyframeTrack: Unsupported typeName: "+a)})(a.type);if(a.times===void 0){let b=[],c=[];_h(a.keys,b,c,"value");a.times=b;a.values=c}let c=b.parse!==void 0?b.parse(a):new b(a.name,a.times,a.values,a.interpolation);if(Yh(a.settings))c.settings={inTangents:Xh(a.settings.inTangents,ci),outTangents:Xh(a.settings.outTangents,ci)};return c},wi=(a,b)=>{let c=a;if(!Array.isArray(a))c=a.geometry&&a.geometry.animations||a.animations;for(let a=0;a<c.length;++a)if(c[a].name===b)return c[a];return null},xi=(a,c,d)=>{Object.defineProperty(d,"name",{value:c,configurable:!0});b(a,c,d)},Ai=class AnimationLoader extends vh{constructor(a){super(a)}load(a,b,c,d){let e=this;Kh(this).load(a,c=>{try{b(e.parse(JSON.parse(c)))}catch(b){if(d)d(b);else error(b);e.manager.itemError(a)}},c,d)}parse(a){let b=[],c=ti;for(let d=0;d<a.length;++d)b.push(c.parse(a[d]));return b}},Ei=a=>typeof HTMLImageElement!="undefined"&&a instanceof HTMLImageElement||typeof HTMLCanvasElement!="undefined"&&a instanceof HTMLCanvasElement||typeof ImageBitmap!="undefined"&&a instanceof ImageBitmap,Fi=class ImageUtils{},Hi=function(a,b="image/png"){let d=a.src;if(String(d).slice(0,5).toLowerCase()==="data:")return d;if(!(()=>{try{return typeof HTMLCanvasElement!="undefined"}catch{return!1}})())return d;let c=a;if(!(a instanceof HTMLCanvasElement)){if(Ji===void 0)Ji=k("canvas");Ji.width=a.width;Ji.height=a.height;let b=Ji.getContext("2d");if(a instanceof ImageData)b.putImageData(a,0,0);else b.drawImage(a,0,0,a.width,a.height);c=Ji}return c.toDataURL(b)},Ii=function(a){if(Ei(a)){let b=k("canvas");b.width=a.width;b.height=a.height;let c=b.getContext("2d");c.drawImage(a,0,0,a.width,a.height);let d=c.getImageData(0,0,a.width,a.height),e=d.data;for(let a=0;a<e.length;++a)e[a]=Yf(e[a]/255)*255;c.putImageData(d,0,0);return b}else if(a.data){let b=a.data.slice(0),c=b instanceof Uint8Array||b instanceof Uint8ClampedArray;for(let a=0;a<b.length;++a)b[a]=c?Math.floor(Yf(b[a]/255)*255):Yf(b[a]);return{data:b,width:a.width,height:a.height}}warn("ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied.");return a},Mi=(a,b)=>{Object.defineProperty(a,"id",{value:b})},Ki=class TextureSource{constructor(a=null){this.isTextureSource=!0;this.uuid=o();this.data=a;this.dataReady=!0;this.version=0;Mi(this,Pi);++Pi}getSize(a){let b=this.data;if(typeof HTMLVideoElement!="undefined"&&b instanceof HTMLVideoElement)a.set(b.videoWidth,b.videoHeight,0);else if(typeof VideoFrame!="undefined"&&b instanceof VideoFrame)a.set(b.displayWidth,b.displayHeight,0);else if(b!==null)a.set(b.width||0,b.height||0,b.depth||0);else a.set(0,0,0);return a}toJSON(a){let b=a===void 0||typeof a=="string";if(!b&&a.images[this.uuid]!==void 0)return a.images[this.uuid];let c={uuid:this.uuid,url:""},d=this.data;if(d!==null){let a;if(Oi.isArray(d)){a=[];let b=d.length;for(let c=0;c<b;++c)if(d[c].isDataTexture)a.push(Ni(d[c].image));else a.push(Ni(d[c]))}else a=Ni(d);c.url=a}if(!b)a.images[this.uuid]=c;return c}},Ni=a=>Ei(a)?Hi(a):a.data?{data:Oi.from(a.data),width:a.width,height:a.height,type:a.data.constructor.name}:(warn("Texture: Unable to serialize Texture."),{}),Li=class Source extends Ki{constructor(a=null){warnOnce("Source: \"Source\" has been renamed to \"TextureSource\". Please update your code to use \"THREE.TextureSource\" instead.");super(a);this.isSource=!0}},Qi=class Texture{constructor(a=void 0,b,c,d,e,f,g,h,i,j){if(a===void 0)a=Qi.DEFAULT_IMAGE;if(b===void 0)b=Qi.DEFAULT_MAPPING;if(c===void 0)c=1001;if(d===void 0)d=1001;if(e===void 0)e=1006;if(f===void 0)f=1008;if(g===void 0)g=1023;if(h===void 0)h=1009;if(i===void 0)i=Qi.DEFAULT_ANISOTROPY;if(j===void 0)j=fd;this.isTexture=!0;let k=Ri;++Ri;this.uuid=o();this.name="";this.source=new Ki(a);this.mipmaps=[];this.mapping=b;this.channel=0;this.wrapS=c;this.wrapT=d;this.magFilter=e;this.minFilter=f;this.anisotropy=i;this.format=g;this.internalFormat=null;this.type=h;this.offset=new S(0,0);this.repeat=new S(1,1);this.center=new S(0,0);this.rotation=0;this.matrixAutoUpdate=!0;this.matrix=new da(void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0);this.generateMipmaps=!0;this.mipmapsAutoUpdate=!0;this.premultiplyAlpha=!1;this.flipY=!0;this.unpackAlignment=4;this.colorSpace=j;this.userData={};this.updateRanges=[];this.version=0;this.onUpdate=null;this.renderTarget=null;this.isRenderTargetTexture=!1;this.isArrayTexture=!!(a&&a.depth&&a.depth>1);this.pmremVersion=0;this.isPMREMTexture=!1;this.normalized=!1;Mi(this,k)}updateMatrix(){let a=this;a.matrix.setUvTransform(a.offset.x,a.offset.y,a.repeat.x,a.repeat.y,a.rotation,a.center.x,a.center.y)}addUpdateRange(a,b){this.updateRanges.push({start:a,count:b})}clearUpdateRanges(){this.updateRanges.length=0}clone(){let a=this;return new a.constructor().copy(a)}copy(a){let b=this;this.name=a.name;this.source=a.source;this.mipmaps=a.mipmaps.slice(0);this.mapping=a.mapping;this.channel=a.channel;this.wrapS=a.wrapS;this.wrapT=a.wrapT;this.magFilter=a.magFilter;this.minFilter=a.minFilter;this.anisotropy=a.anisotropy;this.format=a.format;this.internalFormat=a.internalFormat;this.type=a.type;this.normalized=a.normalized;b.offset.copy(a.offset);b.repeat.copy(a.repeat);b.center.copy(a.center);this.rotation=a.rotation;this.matrixAutoUpdate=a.matrixAutoUpdate;b.matrix.copy(a.matrix);this.generateMipmaps=a.generateMipmaps;this.mipmapsAutoUpdate=a.mipmapsAutoUpdate;this.premultiplyAlpha=a.premultiplyAlpha;this.flipY=a.flipY;this.unpackAlignment=a.unpackAlignment;this.colorSpace=a.colorSpace;this.renderTarget=a.renderTarget;this.isRenderTargetTexture=a.isRenderTargetTexture;this.isPMREMTexture=a.isPMREMTexture;this.isArrayTexture=a.isArrayTexture;this.userData=JSON.parse(JSON.stringify(a.userData));b.needsUpdate=!0;return this}setValues(a){let b=this;for(let c in a){let d=a[c];if(d===void 0){warn("Texture.setValues(): parameter '"+c+"' has value of undefined.");continue}let e=b[c];if(e===void 0){warn("Texture.setValues(): property '"+c+"' does not exist.");continue}if(e&&d&&(e.isVector2&&d.isVector2))e.copy(d);else if(e&&d&&(e.isVector3&&d.isVector3))e.copy(d);else if(e&&d&&(e.isMatrix3&&d.isMatrix3))e.copy(d);else b[c]=d}}toJSON(a){let c=a===void 0||typeof a=="string";if(!c&&a.textures[this.uuid]!==void 0)return a.textures[this.uuid];let b=this,d={metadata:{version:4.7,type:"Texture",generator:"Texture.toJSON"},uuid:b.uuid,name:b.name,image:b.source.toJSON(a).uuid,mapping:b.mapping,channel:b.channel,repeat:[b.repeat.x,b.repeat.y],offset:[b.offset.x,b.offset.y],center:[b.center.x,b.center.y],rotation:b.rotation,wrap:[b.wrapS,b.wrapT],format:b.format,internalFormat:b.internalFormat,type:b.type,normalized:b.normalized,colorSpace:b.colorSpace,minFilter:b.minFilter,magFilter:b.magFilter,anisotropy:b.anisotropy,flipY:b.flipY,generateMipmaps:b.generateMipmaps,mipmapsAutoUpdate:b.mipmapsAutoUpdate,premultiplyAlpha:b.premultiplyAlpha,unpackAlignment:b.unpackAlignment};if(Object.keys(b.userData).length>0)d.userData=b.userData;if(!c)a.textures[this.uuid]=d;return d}dispose(){this.dispatchEvent({type:"dispose"})}transformUv(a){if(this.mapping!==300)return a;a.applyMatrix3(this.matrix);let b=a.x;if(b<0||b>1){let c=this.wrapS;if(c===1e3)a.x=b-Math.floor(b);else if(c===1001){if(b<0)a.x=0;else a.x=1}else if(c===1002)if(Math.abs(Math.floor(b)%2)==1)a.x=Math.ceil(b)-b;else a.x=b-Math.floor(b)}let c=a.y;if(c<0||c>1){let b=this.wrapT;if(b===1e3)a.y=c-Math.floor(c);else if(b===1001){if(c<0)a.y=0;else a.y=1}else if(b===1002)if(Math.abs(Math.floor(c)%2)==1)a.y=Math.ceil(c)-c;else a.y=c-Math.floor(c)}if(this.flipY)a.y=1-a.y;return a}},Ui=class TextureLoader extends vh{constructor(a){super(a)}load(a,b,c,d){let e=new Qi,f=new Nh(this.manager);f.setPriority(this.priority);f.setCache(this.cache);f.setCrossOrigin(this.crossOrigin);f.setPath(this.path);f.load(a,a=>{e.image=a;e.needsUpdate=!0;if(b!==void 0)b(e)},c,d);return e}},Vi=class CubeTexture extends Qi{constructor(a=[],b=301,c,d,e,f,g,h,i,j){super(a,b,c,d,e,f,g,h,i,j);this.isCubeTexture=!0;this.flipY=!1}},Wi=class CanvasTexture extends Qi{constructor(a,b,c,d,e,f,g,h,i){super(a,b,c,d,e,f,g,h,i);this.isCanvasTexture=!0;this.needsUpdate=!0}},Xi=class FramebufferTexture extends Qi{constructor(a,b){super({width:a,height:b});this.isFramebufferTexture=!0;this.magFilter=1003;this.minFilter=1003;this.generateMipmaps=!1;this.needsUpdate=!0}copy(a){Zi.copy.call(this,a);this.source=new Ki(Object.assign({},a.image));return this}},Yi=class ExternalTexture extends Qi{constructor(a=null){super();this.sourceTexture=a;this.isExternalTexture=!0}copy(a){let b=this;Zi.copy.call(this,a);b.sourceTexture=a.sourceTexture;return this}},$i=class CubeTextureLoader extends vh{constructor(a){super(a)}load(a,b,c,d){let e=new Vi;e.colorSpace=gd;let g=new Nh(this.manager);g.setPriority(this.priority);g.setCache(this.cache);g.setCrossOrigin(this.crossOrigin);g.setPath(this.path);let i=0;for(let c=0;c<a.length;++c){{let f=c;g.load(a[f],a=>{e.images[f]=a;i=i+1|0;if(i==6){e.needsUpdate=!0;if(b)b(e)}},void 0,d)}}return e}},_i=class DataTexture extends Qi{constructor(a=null,b=1,c=1,d,e,f,g,h,i=1003,j=1003,k,l){super(null,f,g,h,i,j,d,e,k,l);this.isDataTexture=!0;this.image={data:a,width:b,height:c};this.generateMipmaps=!1;this.flipY=!1;this.unpackAlignment=1}},aj=class Data3DTexture extends Qi{constructor(a=null,b=1,c=1,d=1){super(null);this.isData3DTexture=!0;this.image={data:a,width:b,height:c,depth:d};this.magFilter=1003;this.minFilter=1003;this.wrapR=1001;this.generateMipmaps=!1;this.flipY=!1;this.unpackAlignment=1}copy(a){let b=this;cj.copy.call(this,a);b.wrapR=a.wrapR;return this}},bj=class DataArrayTexture extends Qi{constructor(a=null,b=1,c=1,d=1){super(null);this.isDataArrayTexture=!0;this.image={data:a,width:b,height:c,depth:d};this.magFilter=1003;this.minFilter=1003;this.wrapR=1001;this.generateMipmaps=!1;this.flipY=!1;this.unpackAlignment=1;this.layerUpdates=new dj}copy(a){let b=this;cj.copy.call(this,a);b.wrapR=a.wrapR;return this}addLayerUpdate(a){this.layerUpdates.add(a)}clearLayerUpdates(){this.layerUpdates.clear()}},ej=class DataTextureLoader extends vh{constructor(a){super(a)}load(a,b,c,d){let e=this,f=this,g=new _i,h=Kh(this);h.setResponseType("arraybuffer");h.load(a,a=>{let c,h=!1;try{c=f.parse(a)}catch(a){if(d!==void 0)d(a);else error(a);h=!0}if(!h){e._applyTexData(g,c);if(b)b(g,c)}},c,d);return g}createDataTexture(a){let b=new _i;this._applyTexData(b,this.parse(a));return b}_applyTexData(a,b){if(b.image!==void 0)a.image=b.image;else if(b.data!==void 0){a.image.width=b.width;a.image.height=b.height;a.image.data=b.data}if(b.wrapS!==void 0)a.wrapS=b.wrapS;else a.wrapS=1001;if(b.wrapT!==void 0)a.wrapT=b.wrapT;else a.wrapT=1001;if(b.magFilter!==void 0)a.magFilter=b.magFilter;else a.magFilter=1006;if(b.minFilter!==void 0)a.minFilter=b.minFilter;else a.minFilter=1006;if(b.anisotropy!==void 0)a.anisotropy=b.anisotropy;else a.anisotropy=1;if(b.colorSpace!==void 0)a.colorSpace=b.colorSpace;if(b.flipY!==void 0)a.flipY=b.flipY;if(b.format!==void 0)a.format=b.format;if(b.type!==void 0)a.type=b.type;if(b.mipmaps!==void 0){a.mipmaps=b.mipmaps;a.minFilter=1008}if(b.mipmapCount===1)a.minFilter=1006;if(b.generateMipmaps!==void 0)a.generateMipmaps=b.generateMipmaps;a.needsUpdate=!0}},fj=class CompressedTexture extends Qi{constructor(a=[],b,c,d,e,f,g,h,i,j,k,l){super(null,f,g,h,i,j,d,e,k,l);this.isCompressedTexture=!0;this.image={width:b,height:c};this.mipmaps=a;this.flipY=!1;this.generateMipmaps=!1}},gj=class CompressedArrayTexture extends fj{constructor(a,b,c,d,e,f){super(a,b,c,e,f);this.isCompressedArrayTexture=!0;this.image.depth=d;this.wrapR=1001;this.layerUpdates=new jj}copy(a){let b=this;ij.copy.call(this,a);b.wrapR=a.wrapR;return this}addLayerUpdate(a){this.layerUpdates.add(a)}clearLayerUpdates(){this.layerUpdates.clear()}},hj=class CompressedCubeTexture extends fj{constructor(a,b,c){super(void 0,a[0].width,a[0].height,b,c,301);this.isCompressedCubeTexture=!0;this.isCubeTexture=!0;this.image=a}},kj=class CompressedTextureLoader extends vh{constructor(a){super(a)}load(a,b,c,d){let e=this,f=[],g=new fj,i=Kh(this);i.setResponseType("arraybuffer");if(lj.isArray(a)){let h=0,j=a.length;for(let k=0;k<j;++k){{let j=k;i.load(a[j],a=>{let c=e.parse(a,!0);f[j]={width:c.width,height:c.height,format:c.format,mipmaps:c.mipmaps};h=h+1|0;if(h==6){if(c.mipmapCount===1)g.minFilter=1006;g.image=f;g.format=c.format;g.needsUpdate=!0;if(b)b(g)}},c,d)}}}else i.load(a,a=>{let c=e.parse(a,!0);if(c.isCubemap){let a=c.mipmaps.length/c.mipmapCount;for(let b=0;b<a;++b){f[b]={mipmaps:[]};for(let a=0;a<c.mipmapCount;++a){let d=f[b];d.mipmaps.push(c.mipmaps[b*c.mipmapCount+a]);d.format=c.format;d.width=c.width;d.height=c.height}}g.image=f}else{g.image.width=c.width;g.image.height=c.height;g.mipmaps=c.mipmaps}if(c.mipmapCount===1)g.minFilter=1006;g.format=c.format;g.needsUpdate=!0;if(b)b(g)},c,d);return g}},nj=()=>{if(Bj===null)Bj=new Oe;return Bj},oj=a=>{let b;return a===void 0||a===null?!1:(b=Kg.prototype,a.getX===b.getX&&a.getY===b.getY&&a.getZ===b.getZ&&!a.normalized)},qj=a=>a.setXYZ===Kg.prototype.setXYZ&&!a.normalized,rj=(a,b)=>{if(!oj(b)){a.setFromBufferAttribute(b);return}a.makeEmpty();let c=1/0,d=1/0,e=1/0,f=-(1/0),g=-(1/0),h=-(1/0),k=b.array,i=b.itemSize,j=b.count;for(let a=0;a<j;++a){let m=a*i,b=k[m],j=k[m+1],l=k[m+2];c=Math.min(c,b);d=Math.min(d,j);e=Math.min(e,l);f=Math.max(f,b);g=Math.max(g,j);h=Math.max(h,l)}let l=a.min;l.x=c;l.y=d;l.z=e;let m=a.max;m.x=f;m.y=g;m.z=h},sj=(a,b,c,d,e,f,g,h,i,j)=>{if(!(c>=0&&c<d&&Math.floor(c)==c))throw new TypeError("Cannot read properties of undefined (reading 'add')");let l=c*3;a[l]=a[l]+e;a[l+1]=a[l+1]+f;a[l+2]=a[l+2]+g;b[l]=b[l]+h;b[l+1]=b[l+1]+i;b[l+2]=b[l+2]+j},tj=(a,b)=>{let f=a.array,g=a.itemSize,h=a.normalized,c=new f.constructor(b.length*g),d=0,e=0,i=b.length;for(let h=0;h<i;++h){if(a.isInterleavedBufferAttribute)d=b[h]*a.data.stride+a.offset;else d=b[h]*g;for(let a=0;a<g;++a){c[e]=f[d];++e;d=d+1}}return new Kg(c,g,h)},mj=class BufferGeometry{constructor(){this.isBufferGeometry=!0;let a=xj;++xj;this.uuid=o();this.name="";this.type="BufferGeometry";this.index=null;this.indirect=null;this.indirectOffset=0;this.attributes={};this.morphAttributes={};this.morphTargetsRelative=!1;this.groups=[];this.boundingBox=null;this.boundingSphere=null;this.drawRange={start:0,count:1/0};this.userData={};this._transformed=!1;d(this,"id",a)}getIndex(){return this.index}setIndex(a){if(Array.isArray(a)){if(h(a))this.index=new Rg(a,1,void 0);else this.index=new Pg(a,1,void 0)}else this.index=a;return this}setIndirect(a,b=0){this.indirect=a;this.indirectOffset=b;return this}getIndirect(){return this.indirect}getAttribute(a){return this.attributes[a]}setAttribute(a,b){this.attributes[a]=b;return this}deleteAttribute(a){delete this.attributes[a];return this}hasAttribute(a){return this.attributes[a]!==void 0}addGroup(a,b,c=0){this.groups.push({start:a,count:b,materialIndex:c})}clearGroups(){this.groups=[]}setDrawRange(a,b){this.drawRange.start=a;this.drawRange.count=b}applyMatrix4(a){let b=this,c=this.attributes.position;if(c!==void 0){c.applyMatrix4(a);c.needsUpdate=!0}let d=this.attributes.normal;if(d!==void 0){let e,c=new da(void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0),b=(e=a,c).getNormalMatrix(e);d.applyNormalMatrix(b);d.needsUpdate=!0}let e=this.attributes.tangent;if(e!==void 0){e.transformDirection(a);e.needsUpdate=!0}if(this.boundingBox!==null)b.computeBoundingBox();if(this.boundingSphere!==null)b.computeBoundingSphere();this._transformed=!0;return this}applyQuaternion(a){yj.makeRotationFromQuaternion(a);this.applyMatrix4(yj);return this}rotateX(a){yj.makeRotationX(a);this.applyMatrix4(yj);return this}rotateY(a){yj.makeRotationY(a);this.applyMatrix4(yj);return this}rotateZ(a){yj.makeRotationZ(a);this.applyMatrix4(yj);return this}translate(a,b,c){yj.makeTranslation(a,b,c);this.applyMatrix4(yj);return this}scale(a,b,c){yj.makeScale(a,b,c);this.applyMatrix4(yj);return this}lookAt(a){if(Dj===null)Dj=new Y;let b=Dj;if(a.isVector3)zj.copy(a);else{let b=zj;b.x=a;b.y=void 0}Aj.set(0,0,0);yj.lookAt(zj,Aj,new pe(0,1,0));b.setFromRotationMatrix(yj);yj.compose(Aj,b,new pe(1,1,1));this.applyMatrix4(yj);return this}center(){let a=this;a.computeBoundingBox();a.boundingBox.getCenter(zj).negate();a.translate(zj.x,zj.y,zj.z);return this}setFromPoints(a){let b=this,c=b.getAttribute("position");if(c===void 0){let c=[],d=a.length;for(let b=0;b<d;++b){let d=a[b];c.push(d.x,d.y,d.z||0)}b.setAttribute("position",new Tg(c,3,void 0))}else{let b=Math.min(a.length,c.count);for(let d=0;d<b;++d){let b=a[d];c.setXYZ(d,b.x,b.y,b.z||0)}if(a.length>c.count)warn("BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry.");c.needsUpdate=!0}return this}computeBoundingBox(){let a=this;if(this.boundingBox===null)this.boundingBox=new Oe;let c=this.attributes.position,d=this.morphAttributes.position;if(c&&c.isGLBufferAttribute){error("BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.",a);this.boundingBox.set(new pe(-(1/0),-(1/0),-(1/0)),new pe(1/0,1/0,1/0));return}let b=this.boundingBox;if(c!==void 0){rj(b,c);if(d){let a=nj(),c=d.length;for(let e=0;e<c;++e){rj(a,d[e]);if(this.morphTargetsRelative){Aj.addVectors(b.min,a.min);b.expandByPoint(Aj);Aj.addVectors(b.max,a.max);b.expandByPoint(Aj)}else{b.expandByPoint(a.min);b.expandByPoint(a.max)}}}}else b.makeEmpty();let e=b.min;if(e.x!=e.x||e.y!=e.y||e.z!=e.z)error("BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The \"position\" attribute is likely to have NaN values.",a)}computeBoundingSphere(){let a=this;if(this.boundingSphere===null)this.boundingSphere=new Ke;let b=this.attributes.position,c=this.morphAttributes.position;if(b&&b.isGLBufferAttribute){error("BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.",a);this.boundingSphere.set(new pe,1/0);return}if(b){let d=this.boundingSphere.center,e=nj();rj(e,b);if(c){if(Cj===null)Cj=new Oe;let a=Cj,b=c.length;for(let d=0;d<b;++d){rj(a,c[d]);if(this.morphTargetsRelative){Aj.addVectors(e.min,a.min);e.expandByPoint(Aj);Aj.addVectors(e.max,a.max);e.expandByPoint(Aj)}else{e.expandByPoint(a.min);e.expandByPoint(a.max)}}}e.getCenter(d);let i=d.x,j=d.y,k=d.z,f=0,g=b.count;if(oj(b)){let c=b.array,a=b.itemSize;for(let b=0;b<g;++b){let d=b*a,e=i-c[d],g=j-c[d+1],h=k-c[d+2];f=Math.max(f,e*e+g*g+h*h)}}else{for(let a=0;a<g;++a){let c=i-b.getX(a),d=j-b.getY(a),e=k-b.getZ(a);f=Math.max(f,c*c+d*d+e*e)}}if(c){let a=!!this.morphTargetsRelative,d=c.length;for(let e=0;e<d;++e){let g=c[e],d=g.count;for(let c=0;c<d;++c){let d=g.getX(c),e=g.getY(c),h=g.getZ(c);if(a){d=d+b.getX(c);e=e+b.getY(c);h=h+b.getZ(c)}let l=i-d,m=j-e,n=k-h;f=Math.max(f,l*l+m*m+n*n)}}}this.boundingSphere.radius=Math.sqrt(f);let h=this.boundingSphere.radius;if(h!=h)error("BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The \"position\" attribute is likely to have NaN values.",a)}}computeTangents(){let a=this,h=this.index,i=this.attributes;if(h===null||i.position===void 0||i.normal===void 0||i.uv===void 0){error("BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)");return}let j=i.position,k=i.normal,l=i.uv,b=a.getAttribute("tangent");if(b===void 0||b.count!==j.count){b=new Kg(new uj(4*j.count),4);a.setAttribute("tangent",b)}let c=new wj(j.count),d=j.count,m=d>0?Math.ceil(d):0,e=new vj(m*3),f=new vj(m*3),g=this.groups;if(g.length===0)g=[{start:0,count:h.count}];let n=g.length;for(let a=0;a<n;++a){let d=g[a],i=d.start,b=i+d.count;{let d,a=i;for(;a<b;d=a,a=d+3){let b=h.getX(a),d=h.getX(a+1),g=h.getX(a+2);c[g]=1;c[d]=1;c[b]=1;let i=j.getX(b),k=j.getY(b),n=j.getZ(b),q=j.getX(d)-i,r=j.getY(d)-k,s=j.getZ(d)-n,t=j.getX(g)-i,u=j.getY(g)-k,v=j.getZ(g)-n,o=l.getX(b),p=l.getY(b),w=l.getX(d)-o,x=l.getY(d)-p,y=l.getX(g)-o,z=l.getY(g)-p,A=1/(w*z-y*x);if(A!=A||Math.abs(A)==1/0)continue;let B=(q*z-t*x)*A,C=(r*z-u*x)*A,D=(s*z-v*x)*A,E=(t*w-q*y)*A,F=(u*w-r*y)*A,G=(v*w-s*y)*A;sj(e,f,b,m,B,C,D,E,F,G);sj(e,f,d,m,B,C,D,E,F,G);sj(e,f,g,m,B,C,D,E,F,G)}}}for(let a=0;a<d;++a){let u,v,w,x;if(!c[a])continue;let d=k.getX(a),g=k.getY(a),h=k.getZ(a),n=a*3,i=e[n],j=e[n+1],l=e[n+2],o=d*i+g*j+h*l,p=i-d*o,q=j-g*o,r=l-h*o,m=Math.sqrt(p*p+q*q+r*r),s=1/(m==0||m!=m?1:m),t=(g*l-h*j)*f[n]+(h*i-d*l)*f[n+1]+(d*j-g*i)*f[n+2];b.setXYZW((u=a,v=p*s,w=q*s,x=r*s,u),v,w,x,t<0?-1:1)}this._transformed=!0}computeVertexNormals(){let a=this,f=this.index,b=a.getAttribute("position");if(b===void 0)return;let c=a.getAttribute("normal"),d=!1;if(c===void 0||c.count!==b.count){c=new Kg(new uj(b.count*3),3);a.setAttribute("normal",c);d=!0}let e=!!f,g=oj(b)&&oj(c)&&qj(c)&&(!e||f.getX===Kg.prototype.getX&&!f.normalized);if(!d){let a=c.count;if(g){let d=c.array,b=c.itemSize;for(let c=0;c<a;++c){let a=c*b;d[a]=0;d[a+1]=0;d[a+2]=0}}else{for(let b=0;b<a;++b)c.setXYZ(b,0,0,0)}}let h=e?f.count:b.count;if(g){let g=b.array,a=b.itemSize,i=c.array,d=c.itemSize,j=e?f.array:void 0,k=e?f.itemSize:0;for(let b=0;b<h;b=b+3){let l=e?j[b*k]:b,m=e?j[(b+1)*k]:b+1,n=e?j[(b+2)*k]:b+2,o=l*a,p=m*a,q=n*a,c=g[p],f=g[p+1],h=g[p+2],r=g[q]-c,s=g[q+1]-f,t=g[q+2]-h,u=g[o]-c,v=g[o+1]-f,w=g[o+2]-h,x=s*w-t*v,y=t*u-r*w,z=r*v-s*u,A=l*d,B=m*d,C=n*d;if(e){let a=i[A]+x,b=i[A+1]+y,c=i[A+2]+z,d=i[B]+x,e=i[B+1]+y,f=i[B+2]+z,g=i[C]+x,h=i[C+1]+y,j=i[C+2]+z;i[A]=a;i[A+1]=b;i[A+2]=c;i[B]=d;i[B+1]=e;i[B+2]=f;i[C]=g;i[C+1]=h;i[C+2]=j}else{i[A]=x;i[A+1]=y;i[A+2]=z;i[B]=x;i[B+1]=y;i[B+2]=z;i[C]=x;i[C+1]=y;i[C+2]=z}}}else{for(let a=0;a<h;a=a+3){let o=e?f.getX(a):a,p=e?f.getX(a+1):a+1,q=e?f.getX(a+2):a+2,d=b.getX(o),g=b.getY(o),h=b.getZ(o),i=b.getX(p),j=b.getY(p),k=b.getZ(p),l=b.getX(q),m=b.getY(q),n=b.getZ(q),r=l-i,s=m-j,t=n-k,u=d-i,v=g-j,w=h-k,x=s*w-t*v,y=t*u-r*w,z=r*v-s*u;if(e){let a=c.getX(o)+x,b=c.getY(o)+y,d=c.getZ(o)+z,e=c.getX(p)+x,f=c.getY(p)+y,g=c.getZ(p)+z,h=c.getX(q)+x,i=c.getY(q)+y,j=c.getZ(q)+z;c.setXYZ(o,a,b,d);c.setXYZ(p,e,f,g);c.setXYZ(q,h,i,j)}else{c.setXYZ(o,x,y,z);c.setXYZ(p,x,y,z);c.setXYZ(q,x,y,z)}}}a.normalizeNormals();c.needsUpdate=!0}normalizeNormals(){let b=this.attributes.normal,a=b.count;if(oj(b)&&qj(b)){let d=b.array,c=b.itemSize;for(let b=0;b<a;++b){let h=b*c,a=d[h],e=d[h+1],f=d[h+2],g=Math.sqrt(a*a+e*e+f*f),i=1/(g==0||g!=g?1:g);d[h]=a*i;d[h+1]=e*i;d[h+2]=f*i}}else{for(let c=0;c<a;++c){let a=b.getX(c),d=b.getY(c),e=b.getZ(c),f=Math.sqrt(a*a+d*d+e*e),g=1/(f==0||f!=f?1:f);b.setXYZ(c,a*g,d*g,e*g)}}}toNonIndexed(){if(this.index===null){warn("BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed.");return this}let a=new mj,b=this.index.array,c=this.attributes;for(let d in c){let e=tj(c[d],b);a.setAttribute(d,e)}let d=this.morphAttributes;for(let c in d){let e=[],f=d[c],g=f.length;for(let a=0;a<g;++a){let c=tj(f[a],b);e.push(c)}a.morphAttributes[c]=e}a.morphTargetsRelative=this.morphTargetsRelative;let e=this.groups,f=e.length;for(let b=0;b<f;++b){let c=e[b];a.addGroup(c.start,c.count,c.materialIndex)}return a}toJSON(){let a=this,c={metadata:{version:4.7,type:"BufferGeometry",generator:"BufferGeometry.toJSON"},uuid:this.uuid};if(a.parameters!==void 0&&this._transformed===!0)c.type="BufferGeometry";else c.type=this.type;c.name=this.name;if(Object.keys(this.userData).length>0)c.userData=this.userData;if(a.parameters!==void 0&&this._transformed!==!0){let b=a.parameters;for(let a in b)if(b[a]!==void 0)c[a]=b[a];return c}c.data={attributes:{}};let d=this.index;if(d!==null)c.data.index={type:d.array.constructor.name,array:Array.prototype.slice.call(d.array)};let e=this.attributes;for(let a in e){let b=e[a];c.data.attributes[a]=b.toJSON(c.data)}let f={},b=!1;for(let a in this.morphAttributes){let e=this.morphAttributes[a],d=[],g=e.length;for(let a=0;a<g;++a){let b=e[a];d.push(b.toJSON(c.data))}if(d.length>0){f[a]=d;b=!0}}if(b){c.data.morphAttributes=f;c.data.morphTargetsRelative=this.morphTargetsRelative}let g=this.groups;if(g.length>0)c.data.groups=JSON.parse(JSON.stringify(g));let h=this.boundingSphere;if(h!==null)c.data.boundingSphere=h.toJSON();return c}clone(){let a=this;return new a.constructor().copy(a)}copy(a){let b=this;this.index=null;this.attributes={};this.morphAttributes={};this.groups=[];this.boundingBox=null;this.boundingSphere=null;let c={};this.name=a.name;let d=a.index;if(d!==null)b.setIndex(d.clone());let e=a.attributes;for(let a in e){let d=e[a];b.setAttribute(a,d.clone(c))}let f=a.morphAttributes;for(let a in f){let b=[],d=f[a],e=d.length;for(let a=0;a<e;++a)b.push(d[a].clone(c));this.morphAttributes[a]=b}this.morphTargetsRelative=a.morphTargetsRelative;let g=a.groups,h=g.length;for(let a=0;a<h;++a){let c=g[a];b.addGroup(c.start,c.count,c.materialIndex)}let i=a.boundingBox;if(i!==null)this.boundingBox=i.clone();let j=a.boundingSphere;if(j!==null)this.boundingSphere=j.clone();this.drawRange.start=a.drawRange.start;this.drawRange.count=a.drawRange.count;this.userData=a.userData;this._transformed=a._transformed;return this}dispose(){this.dispatchEvent({type:"dispose"})}},Ej=class InstancedBufferGeometry extends mj{constructor(){super();this.isInstancedBufferGeometry=!0;this.type="InstancedBufferGeometry";this.instanceCount=1/0}copy(a){mj.prototype.copy.call(this,a);this.instanceCount=a.instanceCount;return this}toJSON(){let a=mj.prototype.toJSON.call(this);a.instanceCount=this.instanceCount;a.isInstancedBufferGeometry=!0;return a}},Ij=(a,b,c,d,e)=>{let f;if(d.isInterleavedBufferAttribute)f=new mh(((a,b,c,d)=>{let j=a[d];if(j!==void 0)return j;let k=c.interleavedBuffers[d],e=((a,b,c)=>{let e,d=a[c];return d!==void 0?d:(e=i("Uint32Array",b.arrayBuffers[c]).buffer,a[c]=e,e)})(b,c,k.buffer),g=new ih(i(k.type,e),k.stride);g.uuid=k.uuid;if(k.usage!==void 0)g.setUsage(k.usage);a[d]=g;return g})(a,b,c,d.data),d.itemSize,d.offset,d.normalized);else{let a=i(d.type,d.array);if(e&&d.isInstancedBufferAttribute)f=new fh(a,d.itemSize,d.normalized);else f=new Kg(a,d.itemSize,d.normalized)}if(d.name!==void 0)f.name=d.name;if(d.usage!==void 0)f.setUsage(d.usage);if(d.gpuType!==void 0)f.gpuType=d.gpuType;return f},Fj=class BufferGeometryLoader extends vh{constructor(a){super(a)}load(a,b,c,d){let e=this;Kh(this).load(a,c=>{try{b(e.parse(JSON.parse(c)))}catch(b){if(d)d(b);else error(b);e.manager.itemError(a)}},c,d)}parse(a){let c={},d={},b;if(a.isInstancedBufferGeometry)b=new Ej;else b=new mj;let e=a.data,f=e.index;if(f!==void 0){let c;(c=new Kg(i(f.type,f.array),1),b).setIndex(c)}let g=e.attributes;for(let e in g){let h;(h=Ij(c,d,a.data,g[e],!0),b).setAttribute(e,h)}let h=e.morphAttributes;if(h)for(let e in h){let g=h[e],f=[],i=g.length;for(let b=0;b<i;++b)f.push(Ij(c,d,a.data,g[b],!1));b.morphAttributes[e]=f}if(e.morphTargetsRelative)b.morphTargetsRelative=!0;let j=e.groups||e.drawcalls||e.offsets;if(j!==void 0){let a=j.length;for(let c=0;c!==a;++c){let e,f,g,a=j[c];(e=a.start,f=a.count,g=a.materialIndex,b).addGroup(e,f,g)}}let k=e.boundingSphere;if(k!==void 0){let c;b.boundingSphere=(c=new Ke,c.fromJSON(k))}if(a.name)b.name=a.name;if(a.userData)b.userData=a.userData;return b}},Kj=(a,b,c)=>{if(c!==void 0)a[b]=c},Lj=(a,b,c)=>{if(c&&c.isColor)a[b]=c.getHex()},Mj=(a,b,c,d)=>{let e=!!(c&&c.isTexture);if(e)a[b]=c.toJSON(d).uuid;return e},Nj=a=>{let b=[];for(let c in a){let d=a[c];delete d.metadata;b.push(d)}return b},Jj=class Material{constructor(){this.isMaterial=!0;let a=Pj;++Pj;this.uuid=o();this.name="";this.type="Material";this.blending=1;this.side=0;this.vertexColors=!1;this.opacity=1;this.transparent=!1;this.alphaHash=!1;this.blendSrc=204;this.blendDst=205;this.blendEquation=100;this.blendSrcAlpha=null;this.blendDstAlpha=null;this.blendEquationAlpha=null;this.blendColor=new bg(0,0,0);this.blendAlpha=0;this.depthFunc=3;this.depthTest=!0;this.depthWrite=!0;this.stencilWriteMask=255;this.stencilFunc=519;this.stencilRef=0;this.stencilFuncMask=255;this.stencilFail=7680;this.stencilZFail=7680;this.stencilZPass=7680;this.stencilWrite=!1;this.clippingPlanes=null;this.clipIntersection=!1;this.clipShadows=!1;this.shadowSide=null;this.colorWrite=!0;this.precision=null;this.polygonOffset=!1;this.polygonOffsetFactor=0;this.polygonOffsetUnits=0;this.dithering=!1;this.alphaToCoverage=!1;this.premultipliedAlpha=!1;this.forceSinglePass=!1;this.allowOverride=!0;this.visible=!0;this.toneMapped=!0;this.userData={};this.version=0;this._alphaTest=0;Object.defineProperty(this,"id",{value:a})}onBeforeRender(){}onBeforeCompile(){}customProgramCacheKey(){return this.onBeforeCompile.toString()}setValues(a){if(a===void 0)return;let b=this;for(let c in a){let d=a[c];if(d===void 0){warn("Material: parameter '"+c+"' has value of undefined.");continue}let e=b[c];if(e===void 0){warn("Material: '"+c+"' is not a property of THREE."+b.type+".");continue}if(e&&e.isColor)e.set(d);else if(e&&d&&(e.isVector2&&d.isVector2||e.isEuler&&d.isEuler||e.isVector3&&d.isVector3))e.copy(d);else b[c]=d}}toJSON(a){let c=a===void 0||typeof a=="string";if(c)a={textures:{},images:{}};let b=this,d={metadata:{version:4.7,type:"Material",generator:"Material.toJSON"},uuid:b.uuid,type:b.type,blending:b.blending,side:b.side,shadowSide:b.shadowSide,vertexColors:b.vertexColors,opacity:b.opacity,transparent:b.transparent,blendSrc:b.blendSrc,blendDst:b.blendDst,blendEquation:b.blendEquation,blendSrcAlpha:b.blendSrcAlpha,blendDstAlpha:b.blendDstAlpha,blendEquationAlpha:b.blendEquationAlpha,blendColor:b.blendColor.getHex(),blendAlpha:b.blendAlpha,depthFunc:b.depthFunc,depthTest:b.depthTest,depthWrite:b.depthWrite,colorWrite:b.colorWrite,clipIntersection:b.clipIntersection,clipShadows:b.clipShadows,stencilWriteMask:b.stencilWriteMask,stencilFunc:b.stencilFunc,stencilRef:b.stencilRef,stencilFuncMask:b.stencilFuncMask,stencilFail:b.stencilFail,stencilZFail:b.stencilZFail,stencilZPass:b.stencilZPass,stencilWrite:b.stencilWrite,polygonOffset:b.polygonOffset,polygonOffsetFactor:b.polygonOffsetFactor,polygonOffsetUnits:b.polygonOffsetUnits,dithering:b.dithering,alphaTest:b.alphaTest,alphaHash:b.alphaHash,alphaToCoverage:b.alphaToCoverage,premultipliedAlpha:b.premultipliedAlpha,forceSinglePass:b.forceSinglePass,allowOverride:b.allowOverride,visible:b.visible,toneMapped:b.toneMapped,name:b.name};Lj(d,"color",b.color);Kj(d,"roughness",b.roughness);Kj(d,"metalness",b.metalness);Kj(d,"sheen",b.sheen);Lj(d,"sheenColor",b.sheenColor);Kj(d,"sheenRoughness",b.sheenRoughness);Lj(d,"emissive",b.emissive);Kj(d,"emissiveIntensity",b.emissiveIntensity);Lj(d,"specular",b.specular);Kj(d,"specularIntensity",b.specularIntensity);Lj(d,"specularColor",b.specularColor);Kj(d,"shininess",b.shininess);Kj(d,"clearcoat",b.clearcoat);Kj(d,"clearcoatRoughness",b.clearcoatRoughness);Kj(d,"diffuseRoughness",b.diffuseRoughness);Mj(d,"diffuseRoughnessMap",b.diffuseRoughnessMap,a);Mj(d,"clearcoatMap",b.clearcoatMap,a);Mj(d,"clearcoatRoughnessMap",b.clearcoatRoughnessMap,a);if(Mj(d,"clearcoatNormalMap",b.clearcoatNormalMap,a))d.clearcoatNormalScale=b.clearcoatNormalScale.toArray();Mj(d,"sheenColorMap",b.sheenColorMap,a);Mj(d,"sheenRoughnessMap",b.sheenRoughnessMap,a);Kj(d,"dispersion",b.dispersion);Kj(d,"retroreflectivity",b.retroreflectivity);Kj(d,"iridescence",b.iridescence);Kj(d,"iridescenceIOR",b.iridescenceIOR);Kj(d,"iridescenceThicknessMinimum",b.iridescenceThicknessMinimum);Kj(d,"iridescenceThicknessMaximum",b.iridescenceThicknessMaximum);Mj(d,"iridescenceMap",b.iridescenceMap,a);Mj(d,"iridescenceThicknessMap",b.iridescenceThicknessMap,a);Kj(d,"anisotropy",b.anisotropy);Kj(d,"anisotropyRotation",b.anisotropyRotation);Mj(d,"anisotropyMap",b.anisotropyMap,a);Mj(d,"map",b.map,a);Mj(d,"matcap",b.matcap,a);Mj(d,"alphaMap",b.alphaMap,a);if(Mj(d,"lightMap",b.lightMap,a))d.lightMapIntensity=b.lightMapIntensity;if(Mj(d,"aoMap",b.aoMap,a))d.aoMapIntensity=b.aoMapIntensity;if(Mj(d,"bumpMap",b.bumpMap,a))d.bumpScale=b.bumpScale;if(Mj(d,"normalMap",b.normalMap,a)){d.normalMapType=b.normalMapType;d.normalScale=b.normalScale.toArray()}if(Mj(d,"displacementMap",b.displacementMap,a)){d.displacementScale=b.displacementScale;d.displacementBias=b.displacementBias}Mj(d,"roughnessMap",b.roughnessMap,a);Mj(d,"metalnessMap",b.metalnessMap,a);Mj(d,"emissiveMap",b.emissiveMap,a);Mj(d,"specularMap",b.specularMap,a);Mj(d,"specularIntensityMap",b.specularIntensityMap,a);Mj(d,"specularColorMap",b.specularColorMap,a);if(Mj(d,"envMap",b.envMap,a))if(b.combine!==void 0)d.combine=b.combine;if(b.envMapRotation!==void 0)d.envMapRotation=b.envMapRotation.toArray();Kj(d,"envMapIntensity",b.envMapIntensity);Kj(d,"reflectivity",b.reflectivity);Kj(d,"refractionRatio",b.refractionRatio);Mj(d,"gradientMap",b.gradientMap,a);Kj(d,"transmission",b.transmission);Mj(d,"transmissionMap",b.transmissionMap,a);Kj(d,"thickness",b.thickness);Mj(d,"thicknessMap",b.thicknessMap,a);Kj(d,"attenuationDistance",b.attenuationDistance);if(b.attenuationColor!==void 0)d.attenuationColor=b.attenuationColor.getHex();Kj(d,"size",b.size);Kj(d,"sizeAttenuation",b.sizeAttenuation);if(Qj.isArray(b.clippingPlanes)&&b.clippingPlanes.length>0)d.clippingPlanes=b.clippingPlanes.map(a=>a.toJSON());Kj(d,"rotation",b.rotation);Kj(d,"depthPacking",b.depthPacking);Kj(d,"linewidth",b.linewidth);Kj(d,"linecap",b.linecap);Kj(d,"linejoin",b.linejoin);Kj(d,"dashSize",b.dashSize);Kj(d,"gapSize",b.gapSize);Kj(d,"scale",b.scale);Kj(d,"wireframe",b.wireframe);Kj(d,"wireframeLinewidth",b.wireframeLinewidth);Kj(d,"wireframeLinecap",b.wireframeLinecap);Kj(d,"wireframeLinejoin",b.wireframeLinejoin);Kj(d,"flatShading",b.flatShading);Kj(d,"fog",b.fog);if(Object.keys(b.userData).length>0)d.userData=b.userData;if(c){let b=Nj(a.textures),c=Nj(a.images);if(b.length>0)d.textures=b;if(c.length>0)d.images=c}return d}fromJSON(a,b){let c=this;if(a.uuid!==void 0)c.uuid=a.uuid;if(a.name!==void 0)c.name=a.name;if(a.color!==void 0&&c.color!==void 0)c.color.setHex(a.color);if(a.roughness!==void 0)c.roughness=a.roughness;if(a.metalness!==void 0)c.metalness=a.metalness;if(a.sheen!==void 0)c.sheen=a.sheen;if(a.sheenColor!==void 0){let d,b=new bg(void 0,void 0,void 0);c.sheenColor=(d=a.sheenColor,b).setHex(d)}if(a.sheenRoughness!==void 0)c.sheenRoughness=a.sheenRoughness;if(a.emissive!==void 0&&c.emissive!==void 0)c.emissive.setHex(a.emissive);if(a.specular!==void 0&&c.specular!==void 0)c.specular.setHex(a.specular);if(a.specularIntensity!==void 0)c.specularIntensity=a.specularIntensity;if(a.specularColor!==void 0&&c.specularColor!==void 0)c.specularColor.setHex(a.specularColor);if(a.shininess!==void 0)c.shininess=a.shininess;if(a.clearcoat!==void 0)c.clearcoat=a.clearcoat;if(a.clearcoatRoughness!==void 0)c.clearcoatRoughness=a.clearcoatRoughness;if(a.diffuseRoughness!==void 0)c.diffuseRoughness=a.diffuseRoughness;if(a.dispersion!==void 0)c.dispersion=a.dispersion;if(a.retroreflectivity!==void 0)c.retroreflectivity=a.retroreflectivity;if(a.iridescence!==void 0)c.iridescence=a.iridescence;if(a.iridescenceIOR!==void 0)c.iridescenceIOR=a.iridescenceIOR;if(a.iridescenceThicknessMinimum!==void 0)c.iridescenceThicknessMinimum=a.iridescenceThicknessMinimum;if(a.iridescenceThicknessMaximum!==void 0)c.iridescenceThicknessMaximum=a.iridescenceThicknessMaximum;if(a.iridescenceThicknessRange!==void 0){c.iridescenceThicknessMinimum=a.iridescenceThicknessRange[0];c.iridescenceThicknessMaximum=a.iridescenceThicknessRange[1]}if(a.transmission!==void 0)c.transmission=a.transmission;if(a.thickness!==void 0)c.thickness=a.thickness;if(a.attenuationDistance!==void 0)c.attenuationDistance=a.attenuationDistance;if(a.attenuationColor!==void 0&&c.attenuationColor!==void 0)c.attenuationColor.setHex(a.attenuationColor);if(a.anisotropy!==void 0)c.anisotropy=a.anisotropy;if(a.anisotropyRotation!==void 0)c.anisotropyRotation=a.anisotropyRotation;if(a.fog!==void 0)c.fog=a.fog;if(a.flatShading!==void 0)c.flatShading=a.flatShading;if(a.blending!==void 0)c.blending=a.blending;if(a.combine!==void 0)c.combine=a.combine;if(a.side!==void 0)c.side=a.side;if(a.shadowSide!==void 0)c.shadowSide=a.shadowSide;if(a.opacity!==void 0)c.opacity=a.opacity;if(a.transparent!==void 0)c.transparent=a.transparent;if(a.alphaTest!==void 0)c.alphaTest=a.alphaTest;if(a.alphaHash!==void 0)c.alphaHash=a.alphaHash;if(a.depthFunc!==void 0)c.depthFunc=a.depthFunc;if(a.depthTest!==void 0)c.depthTest=a.depthTest;if(a.depthWrite!==void 0)c.depthWrite=a.depthWrite;if(a.colorWrite!==void 0)c.colorWrite=a.colorWrite;if(a.clippingPlanes!==void 0)c.clippingPlanes=a.clippingPlanes.map(a=>new _e().fromJSON(a));if(a.clipIntersection!==void 0)c.clipIntersection=a.clipIntersection;if(a.clipShadows!==void 0)c.clipShadows=a.clipShadows;if(a.depthPacking!==void 0)c.depthPacking=a.depthPacking;if(a.blendSrc!==void 0)c.blendSrc=a.blendSrc;if(a.blendDst!==void 0)c.blendDst=a.blendDst;if(a.blendEquation!==void 0)c.blendEquation=a.blendEquation;if(a.blendSrcAlpha!==void 0)c.blendSrcAlpha=a.blendSrcAlpha;if(a.blendDstAlpha!==void 0)c.blendDstAlpha=a.blendDstAlpha;if(a.blendEquationAlpha!==void 0)c.blendEquationAlpha=a.blendEquationAlpha;if(a.blendColor!==void 0&&c.blendColor!==void 0)c.blendColor.setHex(a.blendColor);if(a.blendAlpha!==void 0)c.blendAlpha=a.blendAlpha;if(a.stencilWriteMask!==void 0)c.stencilWriteMask=a.stencilWriteMask;if(a.stencilFunc!==void 0)c.stencilFunc=a.stencilFunc;if(a.stencilRef!==void 0)c.stencilRef=a.stencilRef;if(a.stencilFuncMask!==void 0)c.stencilFuncMask=a.stencilFuncMask;if(a.stencilFail!==void 0)c.stencilFail=a.stencilFail;if(a.stencilZFail!==void 0)c.stencilZFail=a.stencilZFail;if(a.stencilZPass!==void 0)c.stencilZPass=a.stencilZPass;if(a.stencilWrite!==void 0)c.stencilWrite=a.stencilWrite;if(a.wireframe!==void 0)c.wireframe=a.wireframe;if(a.wireframeLinewidth!==void 0)c.wireframeLinewidth=a.wireframeLinewidth;if(a.wireframeLinecap!==void 0)c.wireframeLinecap=a.wireframeLinecap;if(a.wireframeLinejoin!==void 0)c.wireframeLinejoin=a.wireframeLinejoin;if(a.rotation!==void 0)c.rotation=a.rotation;if(a.linewidth!==void 0)c.linewidth=a.linewidth;if(a.linecap!==void 0)c.linecap=a.linecap;if(a.linejoin!==void 0)c.linejoin=a.linejoin;if(a.dashSize!==void 0)c.dashSize=a.dashSize;if(a.gapSize!==void 0)c.gapSize=a.gapSize;if(a.scale!==void 0)c.scale=a.scale;if(a.polygonOffset!==void 0)c.polygonOffset=a.polygonOffset;if(a.polygonOffsetFactor!==void 0)c.polygonOffsetFactor=a.polygonOffsetFactor;if(a.polygonOffsetUnits!==void 0)c.polygonOffsetUnits=a.polygonOffsetUnits;if(a.dithering!==void 0)c.dithering=a.dithering;if(a.alphaToCoverage!==void 0)c.alphaToCoverage=a.alphaToCoverage;if(a.premultipliedAlpha!==void 0)c.premultipliedAlpha=a.premultipliedAlpha;if(a.forceSinglePass!==void 0)c.forceSinglePass=a.forceSinglePass;if(a.allowOverride!==void 0)c.allowOverride=a.allowOverride;if(a.visible!==void 0)c.visible=a.visible;if(a.toneMapped!==void 0)c.toneMapped=a.toneMapped;if(a.userData!==void 0)c.userData=a.userData;if(a.vertexColors!==void 0)if(typeof a.vertexColors=="number")c.vertexColors=a.vertexColors>0;else c.vertexColors=a.vertexColors;if(a.size!==void 0)c.size=a.size;if(a.sizeAttenuation!==void 0)c.sizeAttenuation=a.sizeAttenuation;if(a.map!==void 0)c.map=b[a.map]||null;if(a.matcap!==void 0)c.matcap=b[a.matcap]||null;if(a.alphaMap!==void 0)c.alphaMap=b[a.alphaMap]||null;if(a.bumpMap!==void 0)c.bumpMap=b[a.bumpMap]||null;if(a.bumpScale!==void 0)c.bumpScale=a.bumpScale;if(a.normalMap!==void 0)c.normalMap=b[a.normalMap]||null;if(a.normalMapType!==void 0)c.normalMapType=a.normalMapType;if(a.normalScale!==void 0){let e,b=a.normalScale;if(Qj.isArray(b)===!1)b=[b,b];let d=new S;c.normalScale=(e=b,d).fromArray(e)}if(a.displacementMap!==void 0)c.displacementMap=b[a.displacementMap]||null;if(a.displacementScale!==void 0)c.displacementScale=a.displacementScale;if(a.displacementBias!==void 0)c.displacementBias=a.displacementBias;if(a.roughnessMap!==void 0)c.roughnessMap=b[a.roughnessMap]||null;if(a.metalnessMap!==void 0)c.metalnessMap=b[a.metalnessMap]||null;if(a.emissiveMap!==void 0)c.emissiveMap=b[a.emissiveMap]||null;if(a.emissiveIntensity!==void 0)c.emissiveIntensity=a.emissiveIntensity;if(a.specularMap!==void 0)c.specularMap=b[a.specularMap]||null;if(a.specularIntensityMap!==void 0)c.specularIntensityMap=b[a.specularIntensityMap]||null;if(a.specularColorMap!==void 0)c.specularColorMap=b[a.specularColorMap]||null;if(a.envMap!==void 0)c.envMap=b[a.envMap]||null;if(a.envMapRotation!==void 0)c.envMapRotation.fromArray(a.envMapRotation);if(a.envMapIntensity!==void 0)c.envMapIntensity=a.envMapIntensity;if(a.reflectivity!==void 0)c.reflectivity=a.reflectivity;if(a.refractionRatio!==void 0)c.refractionRatio=a.refractionRatio;if(a.lightMap!==void 0)c.lightMap=b[a.lightMap]||null;if(a.lightMapIntensity!==void 0)c.lightMapIntensity=a.lightMapIntensity;if(a.aoMap!==void 0)c.aoMap=b[a.aoMap]||null;if(a.aoMapIntensity!==void 0)c.aoMapIntensity=a.aoMapIntensity;if(a.gradientMap!==void 0)c.gradientMap=b[a.gradientMap]||null;if(a.clearcoatMap!==void 0)c.clearcoatMap=b[a.clearcoatMap]||null;if(a.clearcoatRoughnessMap!==void 0)c.clearcoatRoughnessMap=b[a.clearcoatRoughnessMap]||null;if(a.clearcoatNormalMap!==void 0)c.clearcoatNormalMap=b[a.clearcoatNormalMap]||null;if(a.clearcoatNormalScale!==void 0){let d,b=new S;c.clearcoatNormalScale=(d=a.clearcoatNormalScale,b).fromArray(d)}if(a.diffuseRoughnessMap!==void 0)c.diffuseRoughnessMap=b[a.diffuseRoughnessMap]||null;if(a.iridescenceMap!==void 0)c.iridescenceMap=b[a.iridescenceMap]||null;if(a.iridescenceThicknessMap!==void 0)c.iridescenceThicknessMap=b[a.iridescenceThicknessMap]||null;if(a.transmissionMap!==void 0)c.transmissionMap=b[a.transmissionMap]||null;if(a.thicknessMap!==void 0)c.thicknessMap=b[a.thicknessMap]||null;if(a.anisotropyMap!==void 0)c.anisotropyMap=b[a.anisotropyMap]||null;if(a.sheenColorMap!==void 0)c.sheenColorMap=b[a.sheenColorMap]||null;if(a.sheenRoughnessMap!==void 0)c.sheenRoughnessMap=b[a.sheenRoughnessMap]||null;return c}clone(){let a=this;return new a.constructor().copy(a)}copy(a){let b=this;this.name=a.name;this.blending=a.blending;this.side=a.side;this.vertexColors=a.vertexColors;this.opacity=a.opacity;this.transparent=a.transparent;this.blendSrc=a.blendSrc;this.blendDst=a.blendDst;this.blendEquation=a.blendEquation;this.blendSrcAlpha=a.blendSrcAlpha;this.blendDstAlpha=a.blendDstAlpha;this.blendEquationAlpha=a.blendEquationAlpha;b.blendColor.copy(a.blendColor);this.blendAlpha=a.blendAlpha;this.depthFunc=a.depthFunc;this.depthTest=a.depthTest;this.depthWrite=a.depthWrite;this.stencilWriteMask=a.stencilWriteMask;this.stencilFunc=a.stencilFunc;this.stencilRef=a.stencilRef;this.stencilFuncMask=a.stencilFuncMask;this.stencilFail=a.stencilFail;this.stencilZFail=a.stencilZFail;this.stencilZPass=a.stencilZPass;this.stencilWrite=a.stencilWrite;let d=a.clippingPlanes,c=null;if(d!==null){let a=d.length;c=new Qj(a);for(let b=0;b!==a;++b)c[b]=d[b].clone()}this.clippingPlanes=c;this.clipIntersection=a.clipIntersection;this.clipShadows=a.clipShadows;this.shadowSide=a.shadowSide;this.colorWrite=a.colorWrite;this.precision=a.precision;this.polygonOffset=a.polygonOffset;this.polygonOffsetFactor=a.polygonOffsetFactor;this.polygonOffsetUnits=a.polygonOffsetUnits;this.dithering=a.dithering;b.alphaTest=a.alphaTest;this.alphaHash=a.alphaHash;this.alphaToCoverage=a.alphaToCoverage;this.premultipliedAlpha=a.premultipliedAlpha;this.forceSinglePass=a.forceSinglePass;this.allowOverride=a.allowOverride;this.visible=a.visible;this.toneMapped=a.toneMapped;this.userData=JSON.parse(JSON.stringify(a.userData));return this}dispose(){this.dispatchEvent({type:"dispose"})}},Oj=(a,b,d)=>{c(a,b,function(){return this[d]},function(a){if(this[d]>0!=a>0)this.version=this.version+1;this[d]=a})},Sj=a=>!!a&&(!!a.isColor||!!a.isMatrix3||!!a.isMatrix4||!!a.isVector2||!!a.isVector3||!!a.isVector4||!!a.isTexture||!!a.isQuaternion),Tj=function(a){let b={};for(let c in a){let d={};b[c]=d;let e=a[c];for(let a in e){let b=e[a];if(Sj(b)){if(b.isRenderTargetTexture){warn("UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms().");d[a]=null}else d[a]=b.clone()}else if(Array.isArray(b)){if(Sj(b[0])){let c=[],e=b.length;for(let a=0;a<e;++a)c[a]=b[a].clone();d[a]=c}else d[a]=b.slice()}else d[a]=b}}return b},Uj=function(a){let b={};for(let c=0;c<a.length;++c){let d=Tj(a[c]);for(let a in d)b[a]=d[a]}return b},Vj=a=>{let b=[];for(let c=0;c<a.length;++c)b.push(a[c].clone());return b},Yj=class ShaderMaterial extends Jj{constructor(a){super();this.isShaderMaterial=!0;this.type="ShaderMaterial";this.defines={};this.uniforms={};this.uniformsGroups=[];this.vertexShader=`void main() {
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`;this.fragmentShader=`void main() {
	gl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );
}`;this.linewidth=1;this.wireframe=!1;this.wireframeLinewidth=1;this.fog=!1;this.lights=!1;this.clipping=!1;this.forceSinglePass=!0;this.extensions={clipCullDistance:!1,multiDraw:!1};this.defaultAttributeValues={color:[1,1,1],uv:[0,0],uv1:[0,0]};this.index0AttributeName=void 0;this.uniformsNeedUpdate=!1;this.glslVersion=null;if(a!==void 0)this.setValues(a)}copy(a){let b=this;$j.copy.call(this,a);b.fragmentShader=a.fragmentShader;b.vertexShader=a.vertexShader;b.uniforms=Tj(a.uniforms);b.uniformsGroups=Vj(a.uniformsGroups);b.defines=Object.assign({},a.defines);b.wireframe=a.wireframe;b.wireframeLinewidth=a.wireframeLinewidth;b.fog=a.fog;b.lights=a.lights;b.clipping=a.clipping;b.extensions=Object.assign({},a.extensions);b.glslVersion=a.glslVersion;b.defaultAttributeValues=Object.assign({},a.defaultAttributeValues);b.index0AttributeName=a.index0AttributeName;b.uniformsNeedUpdate=a.uniformsNeedUpdate;return this}toJSON(a){let b=this,c=$j.toJSON.call(this,a);c.glslVersion=b.glslVersion;let d={};c.uniforms=d;let e=b.uniforms;for(let b in e){let c=e[b].value;if(c&&c.isTexture)d[b]={type:"t",value:c.toJSON(a).uuid};else if(c&&c.isColor)d[b]={type:"c",value:c.getHex()};else if(c&&c.isVector2)d[b]={type:"v2",value:c.toArray()};else if(c&&c.isVector3)d[b]={type:"v3",value:c.toArray()};else if(c&&c.isVector4)d[b]={type:"v4",value:c.toArray()};else if(c&&c.isMatrix3)d[b]={type:"m3",value:c.toArray()};else if(c&&c.isMatrix4)d[b]={type:"m4",value:c.toArray()};else d[b]={value:c}}if(Object.keys(b.defines).length>0)c.defines=b.defines;c.vertexShader=b.vertexShader;c.fragmentShader=b.fragmentShader;c.lights=b.lights;c.clipping=b.clipping;let f={},g=b.extensions;for(let a in g)if(g[a]===!0)f[a]=!0;if(Object.keys(f).length>0)c.extensions=f;return c}fromJSON(a,b){let c=this;$j.fromJSON.call(this,a,b);if(a.uniforms!==void 0)for(let d in a.uniforms){let f=a.uniforms[d];c.uniforms[d]={};let g=f.type,h=f.value,e;if(g==="t")e=b[h]||null;else if(g==="c"){let b,a=new bg(void 0,void 0,void 0);e=(b=h,a).setHex(b)}else if(g==="v2")e=new S().fromArray(h);else if(g==="v3")e=new pe().fromArray(h);else if(g==="v4")e=new xe().fromArray(h);else if(g==="m3")e=new da(void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0).fromArray(h);else if(g==="m4")e=ce().fromArray(h);else e=h;c.uniforms[d].value=e}if(a.defines!==void 0)c.defines=a.defines;if(a.vertexShader!==void 0)c.vertexShader=a.vertexShader;if(a.fragmentShader!==void 0)c.fragmentShader=a.fragmentShader;if(a.glslVersion!==void 0)c.glslVersion=a.glslVersion;if(a.extensions!==void 0)for(let b in a.extensions)c.extensions[b]=a.extensions[b];if(a.lights!==void 0)c.lights=a.lights;if(a.clipping!==void 0)c.clipping=a.clipping;return c}},Zj=class RawShaderMaterial extends Yj{constructor(a){super(a);this.isRawShaderMaterial=!0;this.type="RawShaderMaterial"}},_j=class LineBasicMaterial extends Jj{constructor(a){super();this.isLineBasicMaterial=!0;this.type="LineBasicMaterial";this.color=new bg(16777215,void 0,void 0);this.map=null;this.linewidth=1;this.linecap="round";this.linejoin="round";this.fog=!0;this.setValues(a)}copy(a){let b=this;ok.copy.call(this,a);b.color.copy(a.color);b.map=a.map;b.linewidth=a.linewidth;b.linecap=a.linecap;b.linejoin=a.linejoin;b.fog=a.fog;return this}},ak=class LineDashedMaterial extends _j{constructor(a){super(void 0);this.isLineDashedMaterial=!0;this.type="LineDashedMaterial";this.scale=1;this.dashSize=3;this.gapSize=1;this.setValues(a)}copy(a){let b=this;pk.copy.call(this,a);b.scale=a.scale;b.dashSize=a.dashSize;b.gapSize=a.gapSize;return this}},bk=class PointsMaterial extends Jj{constructor(a){super();this.isPointsMaterial=!0;this.type="PointsMaterial";this.color=new bg(16777215,void 0,void 0);this.map=null;this.alphaMap=null;this.size=1;this.sizeAttenuation=!0;this.fog=!0;this.setValues(a)}copy(a){let b=this;ok.copy.call(this,a);b.color.copy(a.color);b.map=a.map;b.alphaMap=a.alphaMap;b.size=a.size;b.sizeAttenuation=a.sizeAttenuation;b.fog=a.fog;return this}},ck=class SpriteMaterial extends Jj{constructor(a){super();this.isSpriteMaterial=!0;this.type="SpriteMaterial";this.color=new bg(16777215,void 0,void 0);this.map=null;this.alphaMap=null;this.rotation=0;this.sizeAttenuation=!0;this.transparent=!0;this.fog=!0;this.setValues(a)}copy(a){let b=this;ok.copy.call(this,a);b.color.copy(a.color);b.map=a.map;b.alphaMap=a.alphaMap;b.rotation=a.rotation;b.sizeAttenuation=a.sizeAttenuation;b.fog=a.fog;return this}},dk=class ShadowMaterial extends Jj{constructor(a){super();this.isShadowMaterial=!0;this.type="ShadowMaterial";this.color=new bg(0,void 0,void 0);this.transparent=!0;this.fog=!0;this.setValues(a)}copy(a){let b=this;ok.copy.call(this,a);b.color.copy(a.color);b.fog=a.fog;return this}},ek=class MeshBasicMaterial extends Jj{constructor(a){super();this.isMeshBasicMaterial=!0;this.type="MeshBasicMaterial";this.color=new bg(16777215,void 0,void 0);this.map=null;this.lightMap=null;this.lightMapIntensity=1;this.aoMap=null;this.aoMapIntensity=1;this.specularMap=null;this.alphaMap=null;this.envMap=null;this.envMapRotation=new je;this.combine=0;this.reflectivity=1;this.refractionRatio=.98;this.wireframe=!1;this.wireframeLinewidth=1;this.wireframeLinecap="round";this.wireframeLinejoin="round";this.fog=!0;this.setValues(a)}copy(a){let b=this;ok.copy.call(this,a);b.color.copy(a.color);b.map=a.map;b.lightMap=a.lightMap;b.lightMapIntensity=a.lightMapIntensity;b.aoMap=a.aoMap;b.aoMapIntensity=a.aoMapIntensity;b.specularMap=a.specularMap;b.alphaMap=a.alphaMap;b.envMap=a.envMap;b.envMapRotation.copy(a.envMapRotation);b.combine=a.combine;b.reflectivity=a.reflectivity;b.refractionRatio=a.refractionRatio;b.wireframe=a.wireframe;b.wireframeLinewidth=a.wireframeLinewidth;b.wireframeLinecap=a.wireframeLinecap;b.wireframeLinejoin=a.wireframeLinejoin;b.fog=a.fog;return this}},fk=class MeshDepthMaterial extends Jj{constructor(a){super();this.isMeshDepthMaterial=!0;this.type="MeshDepthMaterial";this.depthPacking=3200;this.map=null;this.alphaMap=null;this.displacementMap=null;this.displacementScale=1;this.displacementBias=0;this.wireframe=!1;this.wireframeLinewidth=1;this.setValues(a)}copy(a){let b=this;ok.copy.call(this,a);b.depthPacking=a.depthPacking;b.map=a.map;b.alphaMap=a.alphaMap;b.displacementMap=a.displacementMap;b.displacementScale=a.displacementScale;b.displacementBias=a.displacementBias;b.wireframe=a.wireframe;b.wireframeLinewidth=a.wireframeLinewidth;return this}},gk=class MeshDistanceMaterial extends Jj{constructor(a){super();this.isMeshDistanceMaterial=!0;this.type="MeshDistanceMaterial";this.map=null;this.alphaMap=null;this.displacementMap=null;this.displacementScale=1;this.displacementBias=0;this.setValues(a)}copy(a){let b=this;ok.copy.call(this,a);b.map=a.map;b.alphaMap=a.alphaMap;b.displacementMap=a.displacementMap;b.displacementScale=a.displacementScale;b.displacementBias=a.displacementBias;return this}},hk=class MeshLambertMaterial extends Jj{constructor(a){super();this.isMeshLambertMaterial=!0;this.type="MeshLambertMaterial";this.color=new bg(16777215,void 0,void 0);this.map=null;this.lightMap=null;this.lightMapIntensity=1;this.aoMap=null;this.aoMapIntensity=1;this.emissive=new bg(0,void 0,void 0);this.emissiveIntensity=1;this.emissiveMap=null;this.bumpMap=null;this.bumpScale=1;this.normalMap=null;this.normalMapType=0;this.normalScale=new S(1,1);this.displacementMap=null;this.displacementScale=1;this.displacementBias=0;this.specularMap=null;this.alphaMap=null;this.envMap=null;this.envMapRotation=new je;this.combine=0;this.reflectivity=1;this.envMapIntensity=1;this.refractionRatio=.98;this.wireframe=!1;this.wireframeLinewidth=1;this.wireframeLinecap="round";this.wireframeLinejoin="round";this.flatShading=!1;this.fog=!0;this.setValues(a)}copy(a){let b=this;ok.copy.call(this,a);b.color.copy(a.color);b.map=a.map;b.lightMap=a.lightMap;b.lightMapIntensity=a.lightMapIntensity;b.aoMap=a.aoMap;b.aoMapIntensity=a.aoMapIntensity;b.emissive.copy(a.emissive);b.emissiveMap=a.emissiveMap;b.emissiveIntensity=a.emissiveIntensity;b.bumpMap=a.bumpMap;b.bumpScale=a.bumpScale;b.normalMap=a.normalMap;b.normalMapType=a.normalMapType;b.normalScale.copy(a.normalScale);b.displacementMap=a.displacementMap;b.displacementScale=a.displacementScale;b.displacementBias=a.displacementBias;b.specularMap=a.specularMap;b.alphaMap=a.alphaMap;b.envMap=a.envMap;b.envMapRotation.copy(a.envMapRotation);b.combine=a.combine;b.reflectivity=a.reflectivity;b.envMapIntensity=a.envMapIntensity;b.refractionRatio=a.refractionRatio;b.wireframe=a.wireframe;b.wireframeLinewidth=a.wireframeLinewidth;b.wireframeLinecap=a.wireframeLinecap;b.wireframeLinejoin=a.wireframeLinejoin;b.flatShading=a.flatShading;b.fog=a.fog;return this}},ik=class MeshMatcapMaterial extends Jj{constructor(a){super();this.isMeshMatcapMaterial=!0;this.defines={MATCAP:""};this.type="MeshMatcapMaterial";this.color=new bg(16777215,void 0,void 0);this.matcap=null;this.map=null;this.bumpMap=null;this.bumpScale=1;this.normalMap=null;this.normalMapType=0;this.normalScale=new S(1,1);this.displacementMap=null;this.displacementScale=1;this.displacementBias=0;this.alphaMap=null;this.wireframe=!1;this.wireframeLinewidth=1;this.flatShading=!1;this.fog=!0;this.setValues(a)}copy(a){let b=this;ok.copy.call(this,a);b.defines={MATCAP:""};b.color.copy(a.color);b.matcap=a.matcap;b.map=a.map;b.bumpMap=a.bumpMap;b.bumpScale=a.bumpScale;b.normalMap=a.normalMap;b.normalMapType=a.normalMapType;b.normalScale.copy(a.normalScale);b.displacementMap=a.displacementMap;b.displacementScale=a.displacementScale;b.displacementBias=a.displacementBias;b.alphaMap=a.alphaMap;b.wireframe=a.wireframe;b.wireframeLinewidth=a.wireframeLinewidth;b.flatShading=a.flatShading;b.fog=a.fog;return this}},jk=class MeshNormalMaterial extends Jj{constructor(a){super();this.isMeshNormalMaterial=!0;this.type="MeshNormalMaterial";this.bumpMap=null;this.bumpScale=1;this.normalMap=null;this.normalMapType=0;this.normalScale=new S(1,1);this.displacementMap=null;this.displacementScale=1;this.displacementBias=0;this.wireframe=!1;this.wireframeLinewidth=1;this.flatShading=!1;this.setValues(a)}copy(a){let b=this;ok.copy.call(this,a);b.bumpMap=a.bumpMap;b.bumpScale=a.bumpScale;b.normalMap=a.normalMap;b.normalMapType=a.normalMapType;b.normalScale.copy(a.normalScale);b.displacementMap=a.displacementMap;b.displacementScale=a.displacementScale;b.displacementBias=a.displacementBias;b.wireframe=a.wireframe;b.wireframeLinewidth=a.wireframeLinewidth;b.flatShading=a.flatShading;return this}},kk=class MeshPhongMaterial extends Jj{constructor(a){super();this.isMeshPhongMaterial=!0;this.type="MeshPhongMaterial";this.color=new bg(16777215,void 0,void 0);this.specular=new bg(1118481,void 0,void 0);this.shininess=30;this.map=null;this.lightMap=null;this.lightMapIntensity=1;this.aoMap=null;this.aoMapIntensity=1;this.emissive=new bg(0,void 0,void 0);this.emissiveIntensity=1;this.emissiveMap=null;this.bumpMap=null;this.bumpScale=1;this.normalMap=null;this.normalMapType=0;this.normalScale=new S(1,1);this.displacementMap=null;this.displacementScale=1;this.displacementBias=0;this.specularMap=null;this.alphaMap=null;this.envMap=null;this.envMapRotation=new je;this.combine=0;this.reflectivity=1;this.envMapIntensity=1;this.refractionRatio=.98;this.wireframe=!1;this.wireframeLinewidth=1;this.wireframeLinecap="round";this.wireframeLinejoin="round";this.flatShading=!1;this.fog=!0;this.setValues(a)}copy(a){let b=this;ok.copy.call(this,a);b.color.copy(a.color);b.specular.copy(a.specular);b.shininess=a.shininess;b.map=a.map;b.lightMap=a.lightMap;b.lightMapIntensity=a.lightMapIntensity;b.aoMap=a.aoMap;b.aoMapIntensity=a.aoMapIntensity;b.emissive.copy(a.emissive);b.emissiveMap=a.emissiveMap;b.emissiveIntensity=a.emissiveIntensity;b.bumpMap=a.bumpMap;b.bumpScale=a.bumpScale;b.normalMap=a.normalMap;b.normalMapType=a.normalMapType;b.normalScale.copy(a.normalScale);b.displacementMap=a.displacementMap;b.displacementScale=a.displacementScale;b.displacementBias=a.displacementBias;b.specularMap=a.specularMap;b.alphaMap=a.alphaMap;b.envMap=a.envMap;b.envMapRotation.copy(a.envMapRotation);b.combine=a.combine;b.reflectivity=a.reflectivity;b.envMapIntensity=a.envMapIntensity;b.refractionRatio=a.refractionRatio;b.wireframe=a.wireframe;b.wireframeLinewidth=a.wireframeLinewidth;b.wireframeLinecap=a.wireframeLinecap;b.wireframeLinejoin=a.wireframeLinejoin;b.flatShading=a.flatShading;b.fog=a.fog;return this}},lk=class MeshToonMaterial extends Jj{constructor(a){super();this.isMeshToonMaterial=!0;this.defines={TOON:""};this.type="MeshToonMaterial";this.color=new bg(16777215,void 0,void 0);this.map=null;this.gradientMap=null;this.lightMap=null;this.lightMapIntensity=1;this.aoMap=null;this.aoMapIntensity=1;this.emissive=new bg(0,void 0,void 0);this.emissiveIntensity=1;this.emissiveMap=null;this.bumpMap=null;this.bumpScale=1;this.normalMap=null;this.normalMapType=0;this.normalScale=new S(1,1);this.displacementMap=null;this.displacementScale=1;this.displacementBias=0;this.alphaMap=null;this.wireframe=!1;this.wireframeLinewidth=1;this.wireframeLinecap="round";this.wireframeLinejoin="round";this.fog=!0;this.setValues(a)}copy(a){let b=this;ok.copy.call(this,a);b.color.copy(a.color);b.map=a.map;b.gradientMap=a.gradientMap;b.lightMap=a.lightMap;b.lightMapIntensity=a.lightMapIntensity;b.aoMap=a.aoMap;b.aoMapIntensity=a.aoMapIntensity;b.emissive.copy(a.emissive);b.emissiveMap=a.emissiveMap;b.emissiveIntensity=a.emissiveIntensity;b.bumpMap=a.bumpMap;b.bumpScale=a.bumpScale;b.normalMap=a.normalMap;b.normalMapType=a.normalMapType;b.normalScale.copy(a.normalScale);b.displacementMap=a.displacementMap;b.displacementScale=a.displacementScale;b.displacementBias=a.displacementBias;b.alphaMap=a.alphaMap;b.wireframe=a.wireframe;b.wireframeLinewidth=a.wireframeLinewidth;b.wireframeLinecap=a.wireframeLinecap;b.wireframeLinejoin=a.wireframeLinejoin;b.fog=a.fog;return this}},mk=class MeshStandardMaterial extends Jj{constructor(a){super();this.isMeshStandardMaterial=!0;this.type="MeshStandardMaterial";this.defines={STANDARD:""};this.color=new bg(16777215,void 0,void 0);this.roughness=1;this.metalness=0;this.map=null;this.lightMap=null;this.lightMapIntensity=1;this.aoMap=null;this.aoMapIntensity=1;this.emissive=new bg(0,void 0,void 0);this.emissiveIntensity=1;this.emissiveMap=null;this.bumpMap=null;this.bumpScale=1;this.normalMap=null;this.normalMapType=0;this.normalScale=new S(1,1);this.displacementMap=null;this.displacementScale=1;this.displacementBias=0;this.roughnessMap=null;this.metalnessMap=null;this.alphaMap=null;this.envMap=null;this.envMapRotation=new je;this.envMapIntensity=1;this.wireframe=!1;this.wireframeLinewidth=1;this.wireframeLinecap="round";this.wireframeLinejoin="round";this.flatShading=!1;this.fog=!0;this.setValues(a)}copy(a){let b=this;ok.copy.call(this,a);b.defines={STANDARD:""};b.color.copy(a.color);b.roughness=a.roughness;b.metalness=a.metalness;b.map=a.map;b.lightMap=a.lightMap;b.lightMapIntensity=a.lightMapIntensity;b.aoMap=a.aoMap;b.aoMapIntensity=a.aoMapIntensity;b.emissive.copy(a.emissive);b.emissiveMap=a.emissiveMap;b.emissiveIntensity=a.emissiveIntensity;b.bumpMap=a.bumpMap;b.bumpScale=a.bumpScale;b.normalMap=a.normalMap;b.normalMapType=a.normalMapType;b.normalScale.copy(a.normalScale);b.displacementMap=a.displacementMap;b.displacementScale=a.displacementScale;b.displacementBias=a.displacementBias;b.roughnessMap=a.roughnessMap;b.metalnessMap=a.metalnessMap;b.alphaMap=a.alphaMap;b.envMap=a.envMap;b.envMapRotation.copy(a.envMapRotation);b.envMapIntensity=a.envMapIntensity;b.wireframe=a.wireframe;b.wireframeLinewidth=a.wireframeLinewidth;b.wireframeLinecap=a.wireframeLinecap;b.wireframeLinejoin=a.wireframeLinejoin;b.flatShading=a.flatShading;b.fog=a.fog;return this}},nk=class MeshPhysicalMaterial extends mk{constructor(a){super(void 0);this.isMeshPhysicalMaterial=!0;this.defines={STANDARD:"",PHYSICAL:""};this.type="MeshPhysicalMaterial";this.anisotropyRotation=0;this.anisotropyMap=null;this.clearcoatMap=null;this.clearcoatRoughness=0;this.clearcoatRoughnessMap=null;this.clearcoatNormalScale=new S(1,1);this.clearcoatNormalMap=null;this.diffuseRoughnessMap=null;this.ior=1.5;Object.defineProperty(this,"reflectivity",rk);this.iridescenceMap=null;this.iridescenceIOR=1.3;this.iridescenceThicknessMinimum=100;this.iridescenceThicknessMaximum=400;this.iridescenceThicknessMap=null;this.sheenColor=new bg(0,void 0,void 0);this.sheenColorMap=null;this.sheenRoughness=1;this.sheenRoughnessMap=null;this.transmissionMap=null;this.thickness=0;this.thicknessMap=null;this.attenuationDistance=1/0;this.attenuationColor=new bg(1,1,1);this.specularIntensity=1;this.specularIntensityMap=null;this.specularColor=new bg(1,1,1);this.specularColorMap=null;this._anisotropy=0;this._clearcoat=0;this._diffuseRoughness=0;this._dispersion=0;this._iridescence=0;this._retroreflectivity=0;this._sheen=0;this._transmission=0;this.setValues(a)}copy(a){let b=this;qk.copy.call(this,a);b.defines={STANDARD:"",PHYSICAL:""};b.anisotropy=a.anisotropy;b.anisotropyRotation=a.anisotropyRotation;b.anisotropyMap=a.anisotropyMap;b.clearcoat=a.clearcoat;b.clearcoatMap=a.clearcoatMap;b.clearcoatRoughness=a.clearcoatRoughness;b.clearcoatRoughnessMap=a.clearcoatRoughnessMap;b.clearcoatNormalMap=a.clearcoatNormalMap;b.clearcoatNormalScale.copy(a.clearcoatNormalScale);b.diffuseRoughness=a.diffuseRoughness;b.diffuseRoughnessMap=a.diffuseRoughnessMap;b.dispersion=a.dispersion;b.ior=a.ior;b.iridescence=a.iridescence;b.iridescenceMap=a.iridescenceMap;b.iridescenceIOR=a.iridescenceIOR;b.iridescenceThicknessMinimum=a.iridescenceThicknessMinimum;b.iridescenceThicknessMaximum=a.iridescenceThicknessMaximum;b.iridescenceThicknessMap=a.iridescenceThicknessMap;b.retroreflectivity=a.retroreflectivity;b.sheen=a.sheen;b.sheenColor.copy(a.sheenColor);b.sheenColorMap=a.sheenColorMap;b.sheenRoughness=a.sheenRoughness;b.sheenRoughnessMap=a.sheenRoughnessMap;b.transmission=a.transmission;b.transmissionMap=a.transmissionMap;b.thickness=a.thickness;b.thicknessMap=a.thicknessMap;b.attenuationDistance=a.attenuationDistance;b.attenuationColor.copy(a.attenuationColor);b.specularIntensity=a.specularIntensity;b.specularIntensityMap=a.specularIntensityMap;b.specularColor.copy(a.specularColor);b.specularColorMap=a.specularColorMap;return this}},uk=class MaterialLoader extends vh{constructor(a){super(a);this.textures=null;this.textures={}}load(a,b,c,d){let e=this;Kh(this).load(a,c=>{try{b(e.parse(JSON.parse(c)))}catch(b){if(d)d(b);else error(b);e.manager.itemError(a)}},c,d)}parse(a){let c=this.createMaterialFromType(a.type);c.fromJSON(a,this.textures);return c}setTextures(a){this.textures=a;return this}createMaterialFromType(a){return uk.createMaterialFromType(a)}},xk=(a,c,d)=>{Object.defineProperty(d,"name",{value:c,configurable:!0});b(a,c,d)},Ck=class Object3D extends og{constructor(){super();this.isObject3D=!0;d(this,"id",Kk);++Kk;this.uuid=o();this.name="";this.type="Object3D";this.parent=null;this.children=[];this.up=Ck.DEFAULT_UP.clone();let a=new pe,b=new je,c=new Y,e=new pe(1,1,1),f=de([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);{let h=this,d=b,g=c;b._onChange(()=>{g.setFromEuler(d,!1)});c._onChange(()=>{d.setFromQuaternion(g,void 0,!1)});Object.defineProperties(h,{position:{configurable:!0,enumerable:!0,value:a},rotation:{configurable:!0,enumerable:!0,value:b},quaternion:{configurable:!0,enumerable:!0,value:c},scale:{configurable:!0,enumerable:!0,value:e},modelViewMatrix:{value:f},normalMatrix:{value:new da(void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0)}})}this.matrix=de([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);this.matrixWorld=de([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);this.matrixAutoUpdate=Ck.DEFAULT_MATRIX_AUTO_UPDATE;this.matrixWorldAutoUpdate=Ck.DEFAULT_MATRIX_WORLD_AUTO_UPDATE;this.matrixWorldNeedsUpdate=!1;this.layers=new pg;this.visible=!0;this.castShadow=!1;this.receiveShadow=!1;this.frustumCulled=!0;this.renderOrder=0;this.animations=[];this.customDepthMaterial=void 0;this.customDistanceMaterial=void 0;this.static=!1;this.userData={};this.pivot=null}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(a){let e,f,g,b=this;if(b.matrixAutoUpdate)b.updateMatrix();b.matrix.premultiply(a);let d=b.matrix;(e=b.position,f=b.quaternion,g=b.scale,d).decompose(e,f,g);if(b.pivot!==null){let e,a=b.pivot,d=b.position.copy(a);(e=b.matrix,d).applyMatrix4(e).sub(a)}}applyQuaternion(a){this.quaternion.premultiply(a);return this}setRotationFromAxisAngle(a,b){let e,d=this.quaternion;(e=a,d).setFromAxisAngle(e,b)}setRotationFromEuler(a){let d,c=this.quaternion;(d=a,c).setFromEuler(d,!0)}setRotationFromMatrix(a){let d,c=this.quaternion;(d=a,c).setFromRotationMatrix(d)}setRotationFromQuaternion(a){let d,c=this.quaternion;(d=a,c).copy(d)}rotateOnAxis(a,b){let c=this;Mk.setFromAxisAngle(a,b);c.quaternion.multiply(Mk);return this}rotateOnWorldAxis(a,b){let c=this;Mk.setFromAxisAngle(a,b);c.quaternion.premultiply(Mk);return this}rotateX(a){return this.rotateOnAxis(Sk,a)}rotateY(a){return this.rotateOnAxis(Tk,a)}rotateZ(a){return this.rotateOnAxis(Uk,a)}translateOnAxis(a,b){let e,g,c=this,d=Lk.copy(a);(e=c.quaternion,d).applyQuaternion(e);let f=c.position;(g=Lk.multiplyScalar(b),f).add(g);return this}translateX(a){return this.translateOnAxis(Sk,a)}translateY(a){return this.translateOnAxis(Tk,a)}translateZ(a){return this.translateOnAxis(Uk,a)}localToWorld(a){let b=this;this.updateWorldMatrix(!0,!1);return a.applyMatrix4(b.matrixWorld)}worldToLocal(a){let c,b=this;this.updateWorldMatrix(!0,!1);return(c=Nk.copy(b.matrixWorld),a).applyMatrix4(c.invert())}lookAt(a,b,c){let g,d=this;if(a.isVector3)Ok.copy(a);else Ok.set(a,b,c);let e=d.parent;d.updateWorldMatrix(!0,!1);Pk.setFromMatrixPosition(d.matrixWorld);if(d.isCamera||d.isLight)Nk.lookAt(Pk,Ok,d.up);else Nk.lookAt(Ok,Pk,d.up);let f=d.quaternion;(g=Nk,f).setFromRotationMatrix(g);if(e){let b;Nk.extractRotation(e.matrixWorld);Mk.setFromRotationMatrix(Nk);let a=d.quaternion;(b=Mk.invert(),a).premultiply(b)}}add(a,...b){let c=this;if(b.length>0){c.add(a);for(let a=0;a<b.length;++a)c.add(b[a]);return this}if(a===c){error("Object3D.add: object can't be added as a child of itself.",a);return this}if(a&&a.isObject3D){a.removeFromParent();a.parent=c;c.children.push(a);a.dispatchEvent(Vk);Xk.child=a;c.dispatchEvent(Xk);Xk.child=null}else error("Object3D.add: object not an instance of THREE.Object3D.",a);return this}remove(a,...b){let c=this;if(b.length>0){c.remove(a);for(let a=0;a<b.length;++a)c.remove(b[a]);return this}let d=c.children.indexOf(a);if(d!==-1){a.parent=null;c.children.splice(d,1);a.dispatchEvent(Wk);Yk.child=a;c.dispatchEvent(Yk);Yk.child=null}return this}removeFromParent(){let b=this.parent;if(b!==null)b.remove(this);return this}clear(){let a=this;return a.remove(...a.children)}attach(a){let b=this;b.updateWorldMatrix(!0,!1);Nk.copy(b.matrixWorld).invert();if(a.parent!==null){a.parent.updateWorldMatrix(!0,!1);Nk.multiply(a.parent.matrixWorld)}a.applyMatrix4(Nk);a.removeFromParent();a.parent=b;b.children.push(a);a.updateWorldMatrix(!1,!0);a.dispatchEvent(Vk);Xk.child=a;b.dispatchEvent(Xk);Xk.child=null;return this}getObjectById(a){return this.getObjectByProperty("id",a)}getObjectByName(a){return this.getObjectByProperty("name",a)}getObjectByProperty(a,b){let c=this;if(c[a]===b)return c;let d=c.children,e=d.length;for(let c=0;c<e;++c){let e=d[c].getObjectByProperty(a,b);if(e!==void 0)return e}}getObjectsByProperty(a,b,c=[]){let d=this;if(d[a]===b)c.push(d);let e=d.children,f=e.length;for(let d=0;d<f;++d)e[d].getObjectsByProperty(a,b,c);return c}getWorldPosition(a){let b=this;this.updateWorldMatrix(!0,!1);return a.setFromMatrixPosition(b.matrixWorld)}getWorldQuaternion(a){let b=this;this.updateWorldMatrix(!0,!1);b.matrixWorld.decompose(Pk,a,Qk);return a}getWorldScale(a){let b=this;this.updateWorldMatrix(!0,!1);b.matrixWorld.decompose(Pk,Rk,a);return a}getWorldDirection(a){let b=this;b.updateWorldMatrix(!0,!1);let c=b.matrixWorld.elements;return a.set(c[8],c[9],c[10]).normalize()}raycast(){}intersectsFrustum(){return!0}traverse(a){let b=this;a(b);let c=b.children;if(c.length>0)Fk(c,a)}traverseVisible(a){let b=this;if(b.visible===!1)return;a(b);let c=b.children;if(c.length>0)Gk(c,a)}traverseAncestors(a){let c=this.parent;if(c!==null){a(c);c.traverseAncestors(a)}}updateMatrix(){let c,d,e,a=this,b=a.matrix;(c=a.position,d=a.quaternion,e=a.scale,b).compose(c,d,e);let f=a.pivot;if(f!==null){let b=f.x,c=f.y,d=f.z,e=a.matrix.elements;e[12]=e[12]+(b-e[0]*b-e[4]*c-e[8]*d);e[13]=e[13]+(c-e[1]*b-e[5]*c-e[9]*d);e[14]=e[14]+(d-e[2]*b-e[6]*c-e[10]*d)}a.matrixWorldNeedsUpdate=!0}updateMatrixWorld(a){Dk(this,a)}updateWorldMatrix(a,b,c=!1){let d=this,e=d.parent;if(a===!0&&e!==null)e.updateWorldMatrix(!0,!1);if(d.matrixAutoUpdate)d.updateMatrix();if(d.matrixWorldNeedsUpdate||c){if(d.matrixWorldAutoUpdate===!0)if(d.parent===null){let b,a=d.matrixWorld;(b=d.matrix,a).copy(b)}else{let b,c,a=d.matrixWorld;(b=d.parent.matrixWorld,c=d.matrix,a).multiplyMatrices(b,c)}d.matrixWorldNeedsUpdate=!1;c=!0}if(b===!0){let a=d.children,b=a.length;for(let d=0;d<b;++d)a[d].updateWorldMatrix(!1,!0,c)}}toJSON(a){let b=this,c=a===void 0||typeof a=="string",d={};if(c){a={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}};d.metadata={version:4.7,type:"Object",generator:"Object3D.toJSON"}}let e={uuid:b.uuid,type:b.type,name:b.name,castShadow:b.castShadow,receiveShadow:b.receiveShadow,visible:b.visible,frustumCulled:b.frustumCulled,renderOrder:b.renderOrder,static:b.static,matrixAutoUpdate:b.matrixAutoUpdate};if(Object.keys(b.userData).length>0)e.userData=b.userData;e.layers=b.layers.mask;e.matrix=b.matrix.toArray();e.up=b.up.toArray();if(b.pivot!==null)e.pivot=b.pivot.toArray();if(b.morphTargetDictionary!==void 0)e.morphTargetDictionary=Object.assign({},b.morphTargetDictionary);if(b.morphTargetInfluences!==void 0)e.morphTargetInfluences=b.morphTargetInfluences.slice();if(b.isInstancedMesh){e.type="InstancedMesh";e.count=b.count;e.instanceMatrix=b.instanceMatrix.toJSON();if(b.instanceColor!==null)e.instanceColor=b.instanceColor.toJSON()}if(b.isBatchedMesh){e.type="BatchedMesh";e.perObjectFrustumCulled=b.perObjectFrustumCulled;e.sortObjects=b.sortObjects;e.drawRanges=b._drawRanges;e.reservedRanges=b._reservedRanges;e.geometryInfo=b._geometryInfo.map(Jk);e.instanceInfo=b._instanceInfo.map(a=>Object.assign({},a));e.availableInstanceIds=b._availableInstanceIds.slice();e.availableGeometryIds=b._availableGeometryIds.slice();e.nextIndexStart=b._nextIndexStart;e.nextVertexStart=b._nextVertexStart;e.geometryCount=b._geometryCount;e.maxInstanceCount=b._maxInstanceCount;e.maxVertexCount=b._maxVertexCount;e.maxIndexCount=b._maxIndexCount;e.geometryInitialized=b._geometryInitialized;e.matricesTexture=b._matricesTexture.toJSON(a);e.indirectTexture=b._indirectTexture.toJSON(a);if(b._colorsTexture!==null)e.colorsTexture=b._colorsTexture.toJSON(a);if(b.boundingSphere!==null)e.boundingSphere=b.boundingSphere.toJSON();if(b.boundingBox!==null)e.boundingBox=b.boundingBox.toJSON()}if(b.isScene){if(b.background)if(b.background.isColor)e.background=b.background.toJSON();else if(b.background.isTexture)e.background=b.background.toJSON(a).uuid;if(b.environment&&b.environment.isTexture&&b.environment.isRenderTargetTexture!==!0)e.environment=b.environment.toJSON(a).uuid}else if(b.isMesh||b.isLine||b.isPoints){e.geometry=Hk(a,a.geometries,b.geometry);let c=b.geometry.parameters;if(c!==void 0&&c.shapes!==void 0){let b=c.shapes;if(Array.isArray(b)){let c=b.length;for(let d=0;d<c;++d)Hk(a,a.shapes,b[d])}else Hk(a,a.shapes,b)}}if(b.isSkinnedMesh){e.bindMode=b.bindMode;e.bindMatrix=b.bindMatrix.toArray();if(b.skeleton!==void 0){Hk(a,a.skeletons,b.skeleton);e.skeleton=b.skeleton.uuid}}if(b.material!==void 0)if(Array.isArray(b.material)){let c=[],d=b.material.length;for(let e=0;e<d;++e)c.push(Hk(a,a.materials,b.material[e]));e.material=c}else e.material=Hk(a,a.materials,b.material);if(b.children.length>0){e.children=[];for(let c=0;c<b.children.length;++c)e.children.push(b.children[c].toJSON(a).object)}if(b.animations.length>0){e.animations=[];for(let c=0;c<b.animations.length;++c)e.animations.push(Hk(a,a.animations,b.animations[c]))}if(c){let b=Ik(a.geometries),c=Ik(a.materials),e=Ik(a.textures),f=Ik(a.images),g=Ik(a.shapes),h=Ik(a.skeletons),i=Ik(a.animations),j=Ik(a.nodes);if(b.length>0)d.geometries=b;if(c.length>0)d.materials=c;if(e.length>0)d.textures=e;if(f.length>0)d.images=f;if(g.length>0)d.shapes=g;if(h.length>0)d.skeletons=h;if(i.length>0)d.animations=i;if(j.length>0)d.nodes=j}d.object=e;return d}clone(a){let b=this;return new b.constructor().copy(b,a)}copy(a,b=!0){return Ek(this,a,b)}dispose(){this.dispatchEvent({type:"dispose"})}},Dk=(a,b=!1)=>{if(a.matrixAutoUpdate)a.updateMatrix();if(a.matrixWorldNeedsUpdate||b){if(a.matrixWorldAutoUpdate===!0)if(a.parent===null){let c,b=a.matrixWorld;(c=a.matrix,b).copy(c)}else{let c,d,b=a.matrixWorld;(c=a.parent.matrixWorld,d=a.matrix,b).multiplyMatrices(c,d)}a.matrixWorldNeedsUpdate=!1;b=!0}let d=a.children,e=d.length;for(let a=0;a<e;++a)d[a].updateMatrixWorld(b)},Ek=(a,b,c=void 0)=>{let f,h,j,l,n,p;if(c===void 0)c=!0;a.name=b.name;let e=a.up;(f=b.up,e).copy(f);let g=a.position;(h=b.position,g).copy(h);a.rotation.order=b.rotation.order;let i=a.quaternion;(j=b.quaternion,i).copy(j);let k=a.scale;(l=b.scale,k).copy(l);a.pivot=b.pivot!==null?b.pivot.clone():null;let m=a.matrix;(n=b.matrix,m).copy(n);let o=a.matrixWorld;(p=b.matrixWorld,o).copy(p);a.matrixAutoUpdate=b.matrixAutoUpdate;a.matrixWorldAutoUpdate=b.matrixWorldAutoUpdate;a.matrixWorldNeedsUpdate=b.matrixWorldNeedsUpdate;a.layers.mask=b.layers.mask;a.visible=b.visible;a.castShadow=b.castShadow;a.receiveShadow=b.receiveShadow;a.frustumCulled=b.frustumCulled;a.renderOrder=b.renderOrder;a.static=b.static;a.animations=b.animations.slice();a.userData=JSON.parse(JSON.stringify(b.userData));if(c===!0){for(let c=0;c<b.children.length;++c){let d=b.children[c];a.add(d.clone())}}return a},Fk=(a,b)=>{let c=a.length;for(let d=0;d<c;++d){let c=a[d];if(c.traverse===$k){b(c);let a=c.children;if(a.length>0)Fk(a,b)}else c.traverse(b)}},Gk=(a,b)=>{let c=a.length;for(let d=0;d<c;++d){let c=a[d];if(c.traverseVisible===_k){if(c.visible!==!1){b(c);let a=c.children;if(a.length>0)Gk(a,b)}}else c.traverseVisible(b)}},Hk=(a,b,c)=>{if(b[c.uuid]===void 0)b[c.uuid]=c.toJSON(a);return c.uuid},Ik=a=>{let b=[],c=Object.keys(a);for(let d=0;d<c.length;++d){let e=a[c[d]];delete e.metadata;b.push(e)}return b},Jk=function(a){let b=Object.assign({},a);b.boundingBox=a.boundingBox?a.boundingBox.toJSON():void 0;b.boundingSphere=a.boundingSphere?a.boundingSphere.toJSON():void 0;return b},al=class Group extends Ck{constructor(){super();this.isGroup=!0;this.type="Group"}},bl=class Mesh extends Ck{constructor(a=void 0,b){if(a===void 0)a=new mj;if(b===void 0)b=new ek(void 0);super();this.isMesh=!0;this.type="Mesh";this.geometry=a;this.material=b;this.morphTargetDictionary=void 0;this.morphTargetInfluences=void 0;this.count=1;this.updateMorphTargets()}updateMorphTargets(){let a=this,c=a.geometry.morphAttributes,b=Object.keys(c);if(b.length>0){let d=c[b[0]];if(d!==void 0){let b=[],c={};a.morphTargetInfluences=b;a.morphTargetDictionary=c;let e=d.length;for(let a=0;a<e;++a){let e=d[a].name,f=e?e:""+a;b.push(0);c[f]=a}}}}getVertexPosition(a,b){let c=this,d=c.geometry,e=d.attributes.position,f=d.morphAttributes.position,g=d.morphTargetsRelative;b.fromBufferAttribute(e,a);let h=c.morphTargetInfluences;if(f&&h){let j=b.x,k=b.y,l=b.z,c=0,d=0,e=0,i=!!g,m=f.length;for(let b=0;b<m;++b){let p=h[b],q=f[b];if(p===0)continue;let m=q.getX(a),n=q.getY(a),o=q.getZ(a);if(i){c=c+m*p;d=d+n*p;e=e+o*p}else{c=c+(m-j)*p;d=d+(n-k)*p;e=e+(o-l)*p}}b.x=j+c;b.y=k+d;b.z=l+e}return b}_computeIntersections(a,b,c){el(this,a,b,c)}},cl=(a,b,c)=>{Ek(a,b,c);if(b.morphTargetInfluences!==void 0)a.morphTargetInfluences=b.morphTargetInfluences.slice();else a.morphTargetInfluences=void 0;if(b.morphTargetDictionary!==void 0)a.morphTargetDictionary=Object.assign({},b.morphTargetDictionary);else a.morphTargetDictionary=void 0;if(Array.isArray(b.material))a.material=b.material.slice();else a.material=b.material;a.geometry=b.geometry;return a},dl=(a,b,c,d,e,f,g,h,i,j,k,l,m,n,o,p,q,r,s)=>{if(!(o<p))return;let B=b.side,t=B===1,u=B===0,v=e!==null;if(jl===null){jl=new pe;kl=new pe;ll=new pe;ml=new pe;nl=new pe}let w=jl,x=kl,y=ll,z=ml,A=nl;for(let b=o;b<p;b=b+3){let o=0,p=0,B=0;if(f){let a=b*h;o=g[a];p=g[a+h];B=g[a+h*2]}else if(v){o=e.getX(b);p=e.getX(b+1);B=e.getX(b+2)}else{o=b;p=b+1;B=b+2}if(i){let a=o*k;w.x=j[a];w.y=j[a+1];w.z=j[a+2];let b=p*k;x.x=j[b];x.y=j[b+1];x.z=j[b+2];let c=B*k;y.x=j[c];y.y=j[c+1];y.z=j[c+2]}else{a.getVertexPosition(o,w);a.getVertexPosition(p,x);a.getVertexPosition(B,y)}if((t?d.intersectTriangle(y,x,w,!0,z):d.intersectTriangle(w,x,y,u,z))===null)continue;A.copy(z);A.applyMatrix4(a.matrixWorld);let C=c.ray.origin.distanceTo(A);if(C<c.near||C>c.far)continue;let H={distance:C,point:A.clone(),object:a},D=new pe;sf(z,w,x,y,D);if(l)H.uv=wf(l,o,p,B,D,new S);if(m)H.uv1=wf(m,o,p,B,D,new S);if(n){let a=wf(n,o,p,B,D,new pe);H.normal=a;if(a.dot(d.direction)>0)a.multiplyScalar(-1)}let E=new pe;qf(w,x,y,E);H.face={a:o,b:p,c:B,normal:E,materialIndex:r?q:0};H.barycoord=D;H.faceIndex=Math.floor(b/3);s.push(H)}},el=(a,b,c,d)=>{let g=a.geometry,h=a.material,i=g.index,j=g.attributes,k=j.position,l=j.uv,m=j.uv1,n=j.normal,o=g.groups,p=g.drawRange;if(i===null&&k===void 0)return;let q=Kg.prototype,r=q.getX,s=!(g.morphAttributes.position&&a.morphTargetInfluences)&&a.getVertexPosition===ol&&k!==void 0&&k!==null&&k.getX===r&&k.getY===q.getY&&k.getZ===q.getZ&&!k.normalized,t=s?k.array:void 0,u=s?k.itemSize:0,v=i!==null&&i.getX===r&&!i.normalized,w=v?i.array:void 0,x=v?i.itemSize:0,y=i!==null?i.count:k.count,f=p.start,z=f+p.count;if(Array.isArray(h)){let e=o.length;for(let g=0;g<e;++g){let p=o[g],q=p.materialIndex,r=h[q],e=p.start;dl(a,r,b,d,i,v,w,x,s,t,u,l,m,n,Math.max(e,f),Math.min(y,Math.min(e+p.count,z)),q,!0,c)}}else dl(a,h,b,d,i,v,w,x,s,t,u,l,m,n,Math.max(0,f),Math.min(y,z),0,!1,c)},ql=class InstancedMesh extends bl{constructor(a,b,c){super(a,b);this.isInstancedMesh=!0;let d=new rl(c*16);this.instanceMatrix=new fh(d,16,void 0);this.instanceColor=null;this.morphTexture=null;this.count=c;this.boundingBox=null;this.boundingSphere=null;if(this.setMatrixAt===zl){for(let a=0;a<c;++a){let b=a*16;d[b]=1;d[b+5]=1;d[b+10]=1;d[b+15]=1}}else{for(let a=0;a<c;++a)this.setMatrixAt(a,wl)}}computeBoundingBox(){let a=this,g=a.geometry,b=a.count;if(a.boundingBox===null)a.boundingBox=new Oe;if(g.boundingBox===null)g.computeBoundingBox();let c=a.boundingBox,d=g.boundingBox;c.makeEmpty();if(vl===null)vl=new Oe;let e=vl,f=a.getMatrixAt===Al,h=f?a.instanceMatrix.array:void 0;for(let g=0;g<b;++g){if(f)sl.fromArray(h,g*16);else a.getMatrixAt(g,sl);e.copy(d).applyMatrix4(sl);c.union(e)}}computeBoundingSphere(){let a=this,g=a.geometry,b=a.count;if(a.boundingSphere===null)a.boundingSphere=new Ke;if(g.boundingSphere===null)g.computeBoundingSphere();let c=a.boundingSphere,d=g.boundingSphere;c.makeEmpty();if(yl===null)yl=new Ke;let e=yl,f=a.getMatrixAt===Al,h=f?a.instanceMatrix.array:void 0;for(let g=0;g<b;++g){if(f)sl.fromArray(h,g*16);else a.getMatrixAt(g,sl);e.copy(d).applyMatrix4(sl);c.union(e)}}getColorAt(a,b){let c=this.instanceColor;return c===null?b.setRGB(1,1,1):b.fromArray(c.array,a*3)}getMatrixAt(a,b){return b.fromArray(this.instanceMatrix.array,a*16)}getMorphAt(a,b){let c=b.morphTargetInfluences,d=this.morphTexture.source.data.data,e=c.length,f=a*(e+1)+1;for(let a=0;a<e;++a)c[a]=d[f+a]}setColorAt(a,b){let c=this;if(c.instanceColor===null){let a=new rl(c.instanceMatrix.count*3);a.fill(1);c.instanceColor=new fh(a,3,void 0)}b.toArray(c.instanceColor.array,a*3);return this}setMatrixAt(a,b){b.toArray(this.instanceMatrix.array,a*16);return this}setMorphAt(a,b){let c=this,e=b.morphTargetInfluences,f=e.length,g=f+1;if(c.morphTexture===null)c.morphTexture=new _i(new rl(g*c.count),g,c.count,1028,1015);let h=c.morphTexture.source.data.data,d=0;for(let a=0;a<f;++a)d=d+e[a];let i=c.geometry.morphTargetsRelative?1:1-d,j=g*a;h[j]=i;h.set(e,j+1);return this}updateMorphTargets(){}dispose(){super.dispose();let a=this;a.instanceMatrix.dispose();if(a.instanceColor!==null)a.instanceColor.dispose();if(a.morphTexture!==null){a.morphTexture.dispose();a.morphTexture=null}}},Dl=(a,b)=>{let c=Math.min(a.length,b.length);if(a.constructor!==b.constructor){for(let d=0;d<c;++d)b[d]=a[d]}else{let e,d=a.constructor;b.set(new ((e=a.buffer,d))(e,0,c))}},Cl=class BatchedMesh extends bl{constructor(a,b,c=void 0,d){if(c===void 0)c=b*2;super(new mj,d);this.isBatchedMesh=!0;this.perObjectFrustumCulled=!0;this.sortObjects=!0;this.boundingBox=null;this.boundingSphere=null;this.customSort=null;this._instanceInfo=[];this._geometryInfo=[];this._availableInstanceIds=[];this._availableGeometryIds=[];this._nextIndexStart=0;this._nextVertexStart=0;this._geometryCount=0;this._visibilityChanged=!0;this._geometryInitialized=!1;this._maxInstanceCount=a;this._maxVertexCount=b;this._maxIndexCount=c;this._multiDrawCounts=new Gl(a);this._multiDrawStarts=new Gl(a);this._multiDrawCount=0;this._multiDrawBytesPerElement=1;this._mergedDrawCounts=new Gl(a);this._mergedDrawStarts=new Gl(a);this._mergedDrawInstanceCounts=new Gl(a);this._mergedDrawCount=0;this._matricesTexture=null;this._indirectTexture=null;this._colorsTexture=null;this._previousMatricesTexture=null;this._initMatricesTexture();this._initIndirectTexture()}_initMatricesTexture(){let a=this,b=Math.sqrt(a._maxInstanceCount*4);b=Math.ceil(b/4)*4;b=Math.max(b,4);a._matricesTexture=new _i(new Il(b*b*4),b,b,1023,1015)}_initIndirectTexture(){let a=this,b=Math.sqrt(a._maxInstanceCount);b=Math.ceil(b);a._indirectTexture=new _i(new Hl(b*b),b,b,1029,1014)}_initColorsTexture(){let a=this,b=Math.sqrt(a._maxInstanceCount);b=Math.ceil(b);let d=new _i(new Il(b*b*4).fill(1),b,b,1023,1015);d.colorSpace=_f.workingColorSpace;a._colorsTexture=d}_initializeGeometry(a){let b=this,c=b.geometry,d=b._maxVertexCount,e=b._maxIndexCount;if(b._geometryInitialized===!1){for(let b in a.attributes){let l,e=a.getAttribute(b),h=e.array,i=e.itemSize,j=e.normalized,k=h.constructor,g=new Kg(new ((l=d*i,k))(l),i,j);c.setAttribute(b,g)}if(a.getIndex()!==null){let a=d>65535?new Hl(e):new Fl(e);c.setIndex(new Kg(a,1))}b._geometryInitialized=!0}}_validateGeometry(a){let b=this.geometry;if(!!a.getIndex()!=!!b.getIndex())throw new Error("THREE.BatchedMesh: All geometries must consistently have \"index\".");for(let c in b.attributes){if(!a.hasAttribute(c))throw new Error("THREE.BatchedMesh: Added geometry missing \""+c+"\". All geometries must have consistent attributes.");let d=a.getAttribute(c),e=b.getAttribute(c);if(d.itemSize!==e.itemSize||d.normalized!==e.normalized)throw new Error("THREE.BatchedMesh: Added geometry attribute \""+c+"\" has an inconsistent itemSize or normalized value.")}}validateInstanceId(a){let b=this._instanceInfo;if(a<0||a>=b.length||b[a].active===!1)throw new Error("THREE.BatchedMesh: Invalid instanceId "+a+". Instance is either out of range or has been deleted.")}validateGeometryId(a){let b=this._geometryInfo;if(a<0||a>=b.length||b[a].active===!1)throw new Error("THREE.BatchedMesh: Invalid geometryId "+a+". Geometry is either out of range or has been deleted.")}setCustomSort(a){this.customSort=a;return this}computeBoundingBox(){let a=this;if(a.boundingBox===null)a.boundingBox=new Oe;let b=a.boundingBox,c=a._instanceInfo;b.makeEmpty();let d=c.length;for(let e=0;e<d;++e){if(c[e].active===!1)continue;let d=c[e].geometryIndex;a.getMatrixAt(e,Ml);a.getBoundingBoxAt(d,Ql).applyMatrix4(Ml);b.union(Ql)}}computeBoundingSphere(){let a=this;if(a.boundingSphere===null)a.boundingSphere=new Ke;let b=a.boundingSphere,c=a._instanceInfo;b.makeEmpty();let d=c.length;for(let e=0;e<d;++e){if(c[e].active===!1)continue;let d=c[e].geometryIndex;a.getMatrixAt(e,Ml);a.getBoundingSphereAt(d,Rl).applyMatrix4(Ml);b.union(Rl)}}addInstance(a){let i,j,b=this,d=b._instanceInfo,e=b._availableInstanceIds;if(d.length>=b.maxInstanceCount&&e.length==0)throw new Error("THREE.BatchedMesh: Maximum item count reached.");let f={visible:!0,active:!0,geometryIndex:a},c=null;if(e.length>0){e.sort(Jl);c=e.shift();d[c]=f}else{c=d.length;d.push(f)}let g=b._matricesTexture,h=Ml.identity();(i=g.image.data,j=c*16,h).toArray(i,j);g.needsUpdate=!0;let k=b._colorsTexture;if(k){Nl.toArray(k.image.data,c*4);k.needsUpdate=!0}b._visibilityChanged=!0;return c}addGeometry(a,b=-1,c=-1){let d=this;d._initializeGeometry(a);d._validateGeometry(a);let g={vertexStart:-1,vertexCount:-1,reservedVertexCount:-1,indexStart:-1,indexCount:-1,reservedIndexCount:-1,start:-1,count:-1,boundingBox:null,boundingSphere:null,active:!0},h=d._geometryInfo;g.vertexStart=d._nextVertexStart;g.reservedVertexCount=b===-1?a.getAttribute("position").count:b;let e=a.getIndex(),f;if(e!==null){g.indexStart=d._nextIndexStart;g.reservedIndexCount=c===-1?e.count:c}if(g.indexStart!==-1&&g.indexStart+g.reservedIndexCount>d._maxIndexCount||g.vertexStart+g.reservedVertexCount>d._maxVertexCount)throw new Error("THREE.BatchedMesh: Reserved space request exceeds the maximum buffer size.");let i=d._availableGeometryIds;if(i.length>0){i.sort(Jl);f=i.shift();h[f]=g}else{f=d._geometryCount;d._geometryCount=d._geometryCount+1;h.push(g)}d.setGeometryAt(f,a);d._nextIndexStart=g.indexStart+g.reservedIndexCount;d._nextVertexStart=g.vertexStart+g.reservedVertexCount;return f}setGeometryAt(a,b){let c=this;if(a>=c._geometryCount)throw new Error("THREE.BatchedMesh: Maximum geometry count reached.");c._validateGeometry(b);let i=c.geometry,d=i.getIndex(),e=d!==null,f=b.getIndex(),j=c._geometryInfo[a];if(e&&f.count>j.reservedIndexCount||b.attributes.position.count>j.reservedVertexCount)throw new Error("THREE.BatchedMesh: Reserved space not large enough for provided geometry.");let g=j.vertexStart,h=j.reservedVertexCount;j.vertexCount=b.getAttribute("position").count;for(let a in i.attributes){let c=b.getAttribute(a),d=i.getAttribute(a),f=d.itemSize;if(c.isInterleavedBufferAttribute||c.array.constructor!==d.array.constructor){let a=c.count;for(let b=0;b<a;++b){for(let a=0;a<f;++a)d.setComponent(b+g,a,c.getComponent(b,a))}}else d.array.set(c.array,g*f);d.needsUpdate=!0;let e=c.itemSize;for(let a=c.count;a<h;++a){let b=g+a;for(let a=0;a<e;++a)d.setComponent(b,a,0)}d.needsUpdate=!0;d.addUpdateRange(g*e,h*e)}if(e){let a=j.indexStart,c=j.reservedIndexCount,e=b.getIndex().count;j.indexCount=e;for(let b=0;b<e;++b)d.setX(a+b,g+f.getX(b));for(let b=e;b<c;++b)d.setX(a+b,g);d.needsUpdate=!0;d.addUpdateRange(a,c)}j.start=e?j.indexStart:j.vertexStart;j.count=e?j.indexCount:j.vertexCount;j.boundingBox=b.boundingBox!==null?b.boundingBox.clone():null;j.boundingSphere=b.boundingSphere!==null?b.boundingSphere.clone():null;c._visibilityChanged=!0;return a}deleteGeometry(a){let b=this,c=b._geometryInfo;if(a>=c.length||c[a].active===!1)return this;let d=b._instanceInfo,e=d.length;for(let c=0;c<e;++c)if(d[c].active&&d[c].geometryIndex===a)b.deleteInstance(c);c[a].active=!1;b._availableGeometryIds.push(a);b._visibilityChanged=!0;return this}deleteInstance(a){let b=this;b.validateInstanceId(a);b._instanceInfo[a].active=!1;b._availableInstanceIds.push(a);b._visibilityChanged=!0;return this}optimize(){let a=this,b=0,c=0,f=a._geometryInfo,g=f.length,e=[];for(let a=0;a<g;++a)e.push(a);e.sort((a,b)=>f[a].vertexStart-f[b].vertexStart);let h=a.geometry;for(let a=0;a<g;++a){let d=f[e[a]];if(d.active===!1)continue;if(h.index!==null){if(d.indexStart!=c){let a=d.indexStart,e=d.vertexStart,f=d.reservedIndexCount,g=h.index,i=g.array,j=b-e,k=a+f;for(let b=a;b<k;++b)i[b]=i[b]+j;i.copyWithin(c,a,k);g.addUpdateRange(c,f);g.needsUpdate=!0;d.indexStart=c}c=c+d.reservedIndexCount}if(d.vertexStart!=b){let a=d.vertexStart,c=d.reservedVertexCount,e=h.attributes;for(let d in e){let g=e[d],h=g.array,f=g.itemSize;h.copyWithin(b*f,a*f,(a+c)*f);g.addUpdateRange(b*f,c*f);g.needsUpdate=!0}d.vertexStart=b}b=b+d.reservedVertexCount;d.start=h.index?d.indexStart:d.vertexStart}a._nextIndexStart=c;a._nextVertexStart=b;a._visibilityChanged=!0;return this}getBoundingBoxAt(a,b){let c=this;if(a>=c._geometryCount)return null;let d=c.geometry,e=c._geometryInfo[a];if(e.boundingBox===null){let a=new Oe,c=d.index,f=d.attributes.position,b=e.start,g=b+e.count;for(let d=b;d<g;++d){let b=d;if(c)b=c.getX(b);a.expandByPoint(Sl.fromBufferAttribute(f,b))}e.boundingBox=a}b.copy(e.boundingBox);return b}getBoundingSphereAt(a,b){let c=this;if(a>=c._geometryCount)return null;let d=c.geometry,e=c._geometryInfo[a];if(e.boundingSphere===null){let b=new Ke;c.getBoundingBoxAt(a,Ql);Ql.getCenter(b.center);let h=d.index,i=d.attributes.position,j=b.center,f=0,g=e.start,k=g+e.count;for(let a=g;a<k;++a){let b=a;if(h)b=h.getX(b);Sl.fromBufferAttribute(i,b);f=Math.max(f,j.distanceToSquared(Sl))}b.radius=Math.sqrt(f);e.boundingSphere=b}b.copy(e.boundingSphere);return b}setMatrixAt(a,b){let c=this;c.validateInstanceId(a);let d=c._matricesTexture,e=d.image.data;b.toArray(e,a*16);d.needsUpdate=!0;return this}getMatrixAt(a,b){let c=this;c.validateInstanceId(a);return b.fromArray(c._matricesTexture.image.data,a*16)}setColorAt(a,b){let c=this;c.validateInstanceId(a);if(c._colorsTexture===null)c._initColorsTexture();b.toArray(c._colorsTexture.image.data,a*4);c._colorsTexture.needsUpdate=!0;return this}getColorAt(a,b){let c=this;c.validateInstanceId(a);return c._colorsTexture===null?b.isVector4?b.set(1,1,1,1):b.setRGB(1,1,1):b.fromArray(c._colorsTexture.image.data,a*4)}setVisibleAt(a,b){let c=this;c.validateInstanceId(a);return c._instanceInfo[a].visible===b?this:(c._instanceInfo[a].visible=b,c._visibilityChanged=!0,this)}getVisibleAt(a){let b=this;b.validateInstanceId(a);return b._instanceInfo[a].visible}setGeometryIdAt(a,b){let c=this;c.validateInstanceId(a);c.validateGeometryId(b);c._instanceInfo[a].geometryIndex=b;c._visibilityChanged=!0;return this}getGeometryIdAt(a){let b=this;b.validateInstanceId(a);return b._instanceInfo[a].geometryIndex}getGeometryRangeAt(a,b={}){let c=this;c.validateGeometryId(a);let d=c._geometryInfo[a];b.vertexStart=d.vertexStart;b.vertexCount=d.vertexCount;b.reservedVertexCount=d.reservedVertexCount;b.indexStart=d.indexStart;b.indexCount=d.indexCount;b.reservedIndexCount=d.reservedIndexCount;b.start=d.start;b.count=d.count;return b}setInstanceCount(a){let b=this,h=b._availableInstanceIds,i=b._instanceInfo;h.sort(Jl);while(h[h.length-1]===i.length-1){i.pop();h.pop()}if(a<i.length)throw new Error("THREE.BatchedMesh: Instance ids outside the range "+a+" are being used. Cannot shrink instance count.");let c=new Gl(a),d=new Gl(a);Dl(b._multiDrawCounts,c);Dl(b._multiDrawStarts,d);b._multiDrawCounts=c;b._multiDrawStarts=d;let e=new Gl(a),f=new Gl(a),g=new Gl(a);Dl(b._mergedDrawCounts,e);Dl(b._mergedDrawStarts,f);Dl(b._mergedDrawInstanceCounts,g);b._mergedDrawCounts=e;b._mergedDrawStarts=f;b._mergedDrawInstanceCounts=g;b._maxInstanceCount=a;let j=b._indirectTexture,k=b._matricesTexture,l=b._colorsTexture;j.dispose();b._initIndirectTexture();Dl(j.image.data,b._indirectTexture.image.data);k.dispose();b._initMatricesTexture();Dl(k.image.data,b._matricesTexture.image.data);if(l){l.dispose();b._initColorsTexture();Dl(l.image.data,b._colorsTexture.image.data)}if(b._previousMatricesTexture!==null){b._previousMatricesTexture.dispose();b._previousMatricesTexture=null}}setGeometrySize(a,b){let c=this,e=c._geometryInfo,f=e.length,d=-(1/0);for(let a=0;a<f;++a){let b=e[a];if(b.active)d=Math.max(d,b.vertexStart+b.reservedVertexCount)}if(d>a)throw new Error("THREE.BatchedMesh: Geometry vertex values are being used outside the range "+a+". Cannot shrink further.");if(c.geometry.index){let a=-(1/0);for(let b=0;b<f;++b){let c=e[b];if(c.active)a=Math.max(a,c.indexStart+c.reservedIndexCount)}if(a>b)throw new Error("THREE.BatchedMesh: Geometry index values are being used outside the range "+b+". Cannot shrink further.")}let g=c.geometry;g.dispose();c._maxVertexCount=a;c._maxIndexCount=b;if(c._geometryInitialized){c._geometryInitialized=!1;c.geometry=new mj;c._initializeGeometry(g)}let h=c.geometry;if(g.index)Dl(g.index.array,h.index.array);for(let a in g.attributes)Dl(g.attributes[a].array,h.attributes[a].array);c._visibilityChanged=!0}dispose(){super.dispose();let a=this;a.geometry.dispose();a._matricesTexture.dispose();a._matricesTexture=null;a._indirectTexture.dispose();a._indirectTexture=null;if(a._colorsTexture!==null){a._colorsTexture.dispose();a._colorsTexture=null}if(a._previousMatricesTexture!==null){a._previousMatricesTexture.dispose();a._previousMatricesTexture=null}}_updateDrawParameters(a,b,c,d="multiDraw"){let e=this;if(!e._visibilityChanged&&!e.perObjectFrustumCulled&&!e.sortObjects)return;let f=b.getIndex(),g=f!==null?f.array.BYTES_PER_ELEMENT:1,h=1;if(c.wireframe){h=2;g=b.attributes.position.count>65535?4:2}let n=e._instanceInfo,o=e._multiDrawStarts,p=e._multiDrawCounts,q=e._mergedDrawStarts,r=e._mergedDrawCounts,s=e._mergedDrawInstanceCounts,t=e._geometryInfo,i=!!e.perObjectFrustumCulled,u=e._indirectTexture,v=u.image.data,j=!!a.isArrayCamera;if(i)if(j)Pl.setFromArrayCamera(a);else{let c,b=Ml.multiplyMatrices(a.projectionMatrix,a.matrixWorldInverse);(c=e.matrixWorld,b).multiply(c);Ol.setFromProjectionMatrix(Ml,a.coordinateSystem,a.reversedDepth)}let k=d==="merged",l=0,m=0,w=n.length;if(e.sortObjects){let u;Ml.copy(e.matrixWorld).invert();Tl.setFromMatrixPosition(a.matrixWorld).applyMatrix4(Ml);let f=Ul.set(0,0,-1);(u=a.matrixWorld,f).transformDirection(u).transformDirection(Ml);for(let a=0;a<w;++a){let b=n[a];if(b.visible&&b.active){let c=b.geometryIndex;e.getMatrixAt(a,Ml);e.getBoundingSphereAt(c,Rl).applyMatrix4(Ml);if(!(i&&(j?!Pl.intersectsSphere(Rl):!Ol.intersectsSphere(Rl)))){let d=t[c],b=Vl.subVectors(Rl.center,Tl).dot(Ul),f=d.start,g=d.count,i=Wl.pool,j=Wl.list;if(Wl.index>=i.length)i.push({start:-1,count:-1,z:-1,index:-1});let k=i[Wl.index];j.push(k);Wl.index=Wl.index+1;k.start=f;k.count=g;k.z=b;k.index=a}}}let y=Wl.list,z=e.customSort;if(z===null)y.sort(c.transparent?Ll:Kl);else z.call(e,y,a);let A=y.length;for(let a=0;a<A;++a){let e,b=y[a],c=b.start*g*h,d=b.count*h;m=El((e=b.index,k),c,d,e,l,m,o,p,q,r,s,v);++l}Wl.list.length=0;Wl.index=0}else{for(let a=0;a<w;++a){let b=n[a];if(b.visible&&b.active){let d=b.geometryIndex,c=!1;if(i){e.getMatrixAt(a,Ml);e.getBoundingSphereAt(d,Rl).applyMatrix4(Ml);c=j?!Pl.intersectsSphere(Rl):!Ol.intersectsSphere(Rl)}if(!c){let b=t[d];m=El(k,b.start*g*h,b.count*h,a,l,m,o,p,q,r,s,v);++l}}}}u.needsUpdate=!0;e._multiDrawCount=l;e._mergedDrawCount=m;e._multiDrawBytesPerElement=g;e._visibilityChanged=!1}},El=(a,b,c,d,e,f,g,h,i,j,k,l)=>{if(a){if(f>0&&i[f-1]===b&&j[f-1]===c)k[f-1]=k[f-1]+1;else{i[f]=b;j[f]=c;k[f]=1;++f}}else{g[e]=b;h[e]=c}l[e]=d;return f},am=class Sprite extends Ck{constructor(a=void 0){if(a===void 0)a=new ck(void 0);super();this.isSprite=!0;this.type="Sprite";if(cm===void 0){let a=new mj,b=new Float32Array(20);b.set([-.5,-.5,0,0,0,.5,-.5,0,1,0,.5,.5,0,1,1,-.5,.5,0,0,1]);let c=new ih(b,5);a.setIndex([0,1,2,0,2,3]);a.setAttribute("position",new mh(c,3,0,!1));a.setAttribute("uv",new mh(c,2,3,!1));cm=a}this.geometry=cm;this.material=a;this.center=new S(.5,.5);this.count=1}toJSON(a){let b=this,c=super.toJSON(a);c.object.center=b.center.toArray();return c}},bm=(a,b,c,d,e,f,g,h,i)=>{let l=(b-e.x+.5)*f.x,m=(c-e.y+.5)*f.y,j=l,k=m;if(g){j=i*l-h*m;k=h*l+i*m}a.x=d.x+j;a.y=d.y+k;a.z=d.z;a.applyMatrix4(gm)},om=class Points extends Ck{constructor(a=void 0,b){if(a===void 0)a=new mj;if(b===void 0)b=new bk(void 0);super();this.isPoints=!0;this.type="Points";this.geometry=a;this.material=b;this.morphTargetDictionary=void 0;this.morphTargetInfluences=void 0;this.updateMorphTargets()}updateMorphTargets(){let a=this,c=a.geometry.morphAttributes,b=Object.keys(c);if(b.length>0){let d=c[b[0]];if(d!==void 0){let b=[],c={};a.morphTargetInfluences=b;a.morphTargetDictionary=c;let e=d.length;for(let a=0;a<e;++a){let e=d[a].name||""+a;b.push(0);c[e]=a}}}}},pm=(a,b,c,d,e,f,g,h)=>{let i=a.distanceSqToPoint(b);if(i<d){let d=new pe;a.closestPointToPoint(b,d);d.applyMatrix4(e);let j=f.ray.origin.distanceTo(d);if(j<f.near||j>f.far)return;g.push({distance:j,distanceToRay:Math.sqrt(i),point:d,index:c,face:null,faceIndex:null,barycoord:null,object:h})}},vm=class Line extends Ck{constructor(a=void 0,b){if(a===void 0)a=new mj;if(b===void 0)b=new _j(void 0);super();this.isLine=!0;this.type="Line";this.geometry=a;this.material=b;this.morphTargetDictionary=void 0;this.morphTargetInfluences=void 0;this.updateMorphTargets()}computeLineDistances(){let b=this.geometry;if(b.index===null){let f=b.attributes.position,a=f.count,c=1;if(a>1)c=Math.ceil(a)|0;let d=new Float32Array(c),e=0;for(let b=1;b<a;++b){ym.fromBufferAttribute(f,b-1);zm.fromBufferAttribute(f,b);e=e+ym.distanceTo(zm);d[b]=e}b.setAttribute("lineDistance",new Tg(d,1,void 0))}else warn("Line.computeLineDistances(): Computation only possible with non-indexed BufferGeometry.");return this}updateMorphTargets(){let a=this,c=a.geometry.morphAttributes,b=Object.keys(c);if(b.length>0){let d=c[b[0]];if(d!==void 0){let b=[],c={};a.morphTargetInfluences=b;a.morphTargetDictionary=c;let e=d.length;for(let a=0;a<e;++a){let e=d[a].name||""+a;b.push(0);c[e]=a}}}}},wm=(a,b,c)=>{Ek(a,b,c);a.morphTargetInfluences=b.morphTargetInfluences!==void 0?b.morphTargetInfluences.slice():void 0;a.morphTargetDictionary=b.morphTargetDictionary!==void 0?Object.assign({},b.morphTargetDictionary):void 0;a.material=Array.isArray(b.material)?b.material.slice():b.material;a.geometry=b.geometry;return a},xm=(a,b,c,d,e,f,g)=>{let m,k=a.geometry.attributes.position;ym.fromBufferAttribute(k,e);zm.fromBufferAttribute(k,f);if(c.distanceSqToSegment(ym,zm,Dm,Em)>d)return;let i=a.matrixWorld;Dm.applyMatrix4(i);let j=b.ray.origin.distanceTo(Dm);return j<b.near||j>b.far?void 0:{distance:j,point:(m=Em.clone(),m.applyMatrix4(i)),index:g,face:null,faceIndex:null,barycoord:null,object:a}},Gm=class LineLoop extends vm{constructor(a,b){super(a,b);this.isLineLoop=!0;this.type="LineLoop"}},Hm=class LineSegments extends vm{constructor(a,b){super(a,b);this.isLineSegments=!0;this.type="LineSegments"}computeLineDistances(){let b=this.geometry;if(b.index===null){let f=b.attributes.position,a=f.count,c=0;if(a>0)c=Math.ceil(a*.5)*2|0;let d=new Float32Array(c),e=0;for(let b=0;b<a;b=b+2){Im.fromBufferAttribute(f,b);Jm.fromBufferAttribute(f,b+1);d[b]=e;e=e+Im.distanceTo(Jm);d[b+1]=e}b.setAttribute("lineDistance",new Tg(d,1,void 0))}else warn("LineSegments.computeLineDistances(): Computation only possible with non-indexed BufferGeometry.");return this}},Km=class LOD extends Ck{constructor(){super();this.isLOD=!0;this._currentLevel=0;this.type="LOD";Object.defineProperty(this,"levels",{enumerable:!0,value:[]});this.autoUpdate=!0}copy(a,b=void 0){super.copy(a,!1);let c=this,d=a.levels,e=d.length;for(let a=0;a<e;++a){let b=d[a];c.addLevel(b.object.clone(),b.distance,b.hysteresis)}c.autoUpdate=a.autoUpdate;return this}addLevel(a,b=0,c=0){let d=Math.abs(b),e=this,g=e.levels,f=0;for(;f<g.length;++f)if(d<g[f].distance)break;g.splice(f,0,{distance:d,hysteresis:c,object:a});e.add(a);return this}removeLevel(a){let b=this,c=b.levels;for(let d=0;d<c.length;++d)if(c[d].distance===a){let a=c.splice(d,1);b.remove(a[0].object);return!0}return!1}getCurrentLevel(){return this._currentLevel}getObjectForDistance(a){let b=this.levels,c=b.length;if(c>0){let d=1;for(;d<c;++d){let e=b[d],c=e.distance;if(e.object.visible)c=c-c*e.hysteresis;if(a<c)break}return b[d-1].object}return null}update(a){let b=this,c=b.levels,d=c.length;if(d>1){Lm.setFromMatrixPosition(a.matrixWorld);Mm.setFromMatrixPosition(b.matrixWorld);let f=Lm.distanceTo(Mm)/a.zoom;c[0].object.visible=!0;let e=1;for(;e<d;++e){let b=c[e],a=b.distance;if(b.object.visible)a=a-a*b.hysteresis;if(f>=a){c[e-1].object.visible=!1;b.object.visible=!0}else break}b._currentLevel=e-1;for(;e<d;++e)c[e].object.visible=!1}}toJSON(a){let b=this,c=super.toJSON(a);c.object.autoUpdate=b.autoUpdate;let d=[];c.object.levels=d;let e=b.levels,f=e.length;for(let a=0;a<f;++a){let b=e[a];d.push({object:b.object.uuid,distance:b.distance,hysteresis:b.hysteresis})}return c}},Nm=class SkinnedMesh extends bl{constructor(a,b){super(a,b);this.isSkinnedMesh=!0;this.type="SkinnedMesh";this.bindMode=mb;this.bindMatrix=ce();this.bindMatrixInverse=ce();this.boundingBox=null;this.boundingSphere=null}computeBoundingBox(){let a=this,e=a.geometry;if(a.boundingBox===null)a.boundingBox=new Oe;let b=a.boundingBox;b.makeEmpty();let d=e.getAttribute("position").count;for(let c=0;c<d;++c){a.getVertexPosition(c,Pm);b.expandByPoint(Pm)}}computeBoundingSphere(){let a=this,e=a.geometry;if(a.boundingSphere===null)a.boundingSphere=new Ke;let b=a.boundingSphere;b.makeEmpty();let d=e.getAttribute("position").count;for(let c=0;c<d;++c){a.getVertexPosition(c,Pm);b.expandByPoint(Pm)}}getVertexPosition(a,b){super.getVertexPosition(a,b);this.applyBoneTransform(a,b);return b}bind(a,b){let e,g,c=this;c.skeleton=a;if(b===void 0){c.updateMatrixWorld(!0);c.skeleton.calculateInverses();b=c.matrixWorld}let d=c.bindMatrix;(e=b,d).copy(e);let f=c.bindMatrixInverse;(g=b,f).copy(g).invert()}pose(){this.skeleton.pose()}normalizeSkinWeights(){let b=this.geometry.attributes.skinWeight,c=1/0,a=b.count;for(let d=0;d<a;++d){let a=b.getX(d),e=b.getY(d),f=b.getZ(d),g=b.getW(d),h=1/(Math.abs(a)+Math.abs(e)+Math.abs(f)+Math.abs(g));if(h!=c){a=a*h;e=e*h;f=f*h;g=g*h}else{a=1;e=0;f=0;g=0}b.setXYZW(d,a,e,f,g)}}updateMatrixWorld(a){super.updateMatrixWorld(a);let b=this;if(b.bindMode===mb){let c,a=b.bindMatrixInverse;(c=b.matrixWorld,a).copy(c).invert()}else if(b.bindMode===nb){let c,a=b.bindMatrixInverse;(c=b.bindMatrix,a).copy(c).invert()}else warn("SkinnedMesh: Unrecognized bindMode: "+b.bindMode)}applyBoneTransform(a,b){let c=this,t=c.skeleton,u=c.geometry.attributes,v=u.skinIndex,w=u.skinWeight,d=v.getX(a),e=v.getY(a),f=v.getZ(a),g=v.getW(a),h=w.getX(a),i=w.getY(a),j=w.getZ(a),k=w.getW(a),l=!!b.isVector4,m=b.x,n=b.y,o=b.z,p=1;if(l){let a=b.w;if(a!==void 0)p=a;b.set(0,0,0,0)}else b.set(0,0,0);let x=c.bindMatrix.elements,y=x[0]*m+x[4]*n+x[8]*o+x[12]*p,z=x[1]*m+x[5]*n+x[9]*o+x[13]*p,A=x[2]*m+x[6]*n+x[10]*o+x[14]*p,B=x[3]*m+x[7]*n+x[11]*o+x[15]*p,C=t.bones,D=t.boneInverses,q=0,r=0,s=0;for(let a=0;a<4;++a){let b=0,c=0;if(a==0){b=h;c=d}else if(a==1){b=i;c=e}else if(a==2){b=j;c=f}else{b=k;c=g}if(b!=0){Om.multiplyMatrices(C[c].matrixWorld,D[c]);let a=Om.elements;q=q+(a[0]*y+a[4]*z+a[8]*A+a[12]*B)*b;r=r+(a[1]*y+a[5]*z+a[9]*A+a[13]*B)*b;s=s+(a[2]*y+a[6]*z+a[10]*A+a[14]*B)*b}}b.x=q;b.y=r;b.z=s;if(l)b.w=B;return b.applyMatrix4(c.bindMatrixInverse)}},Um=class Bone extends Ck{constructor(){super();this.isBone=!0;this.type="Bone"}},Vm=class Skeleton{constructor(a=[],b=[]){this.uuid=o();this.bones=a.slice(0);this.boneInverses=b;this.boneMatrices=null;this.previousBoneMatrices=null;this.boneTexture=null;this.previousBoneTexture=null;this.init()}init(){let a=this.bones,b=this.boneInverses;this.boneMatrices=new Float32Array(a.length*16|0);if(b.length==0)this.calculateInverses();else if(a.length!=b.length){warn("Skeleton: Number of inverse bone matrices does not match amount of bones.");let a=[];this.boneInverses=a;let b=this.bones.length;for(let c=0;c<b;++c)a.push(ce())}}calculateInverses(){let a=this.boneInverses;a.length=0;let b=this.bones,c=b.length;for(let d=0;d<c;++d){let c=ce(),e=b[d];if(e)c.copy(e.matrixWorld).invert();a.push(c)}}pose(){let a=this.bones,b=this.boneInverses,c=a.length;for(let d=0;d<c;++d){let c=a[d];if(c){let e,a=c.matrixWorld;(e=b[d],a).copy(e).invert()}}for(let b=0;b<c;++b){let c=a[b];if(c){let a=c.matrix;if(c.parent&&c.parent.isBone){a.copy(c.parent.matrixWorld).invert();a.multiply(c.matrixWorld)}else a.copy(c.matrixWorld);a.decompose(c.position,c.quaternion,c.scale)}}}update(){let a=this.bones,b=this.boneInverses,c=this.boneMatrices,d=this.boneTexture,e=a.length;for(let d=0;d<e;++d){let f=a[d],e=f?f.matrixWorld.elements:Wm,g=b[d].elements,h=e[0],i=e[4],j=e[8],k=e[12],l=e[1],m=e[5],n=e[9],o=e[13],p=e[2],q=e[6],r=e[10],s=e[14],t=e[3],u=e[7],v=e[11],w=e[15],x=d*16;for(let a=0;a<16;a=a+4){let b=g[a],d=g[a+1],e=g[a+2],f=g[a+3];c[x+a]=h*b+i*d+j*e+k*f;c[x+a+1]=l*b+m*d+n*e+o*f;c[x+a+2]=p*b+q*d+r*e+s*f;c[x+a+3]=t*b+u*d+v*e+w*f}}if(d!==null)d.needsUpdate=!0}clone(){return new Vm(this.bones,this.boneInverses)}computeBoneTexture(){let a=Math.sqrt(this.bones.length*4);a=Math.ceil(a/4)*4;a=Math.max(a,4);let b=new Float32Array(a*a*4|0);b.set(this.boneMatrices);let c=new _i(b,a,a,1023,1015);c.needsUpdate=!0;this.boneMatrices=b;this.boneTexture=c;return this}getBoneByName(a){let b=this.bones,c=b.length;for(let d=0;d<c;++d){let c=b[d];if(c.name===a)return c}}dispose(){if(this.boneTexture!==null){this.boneTexture.dispose();this.boneTexture=null}if(this.previousBoneTexture!==null){this.previousBoneTexture.dispose();this.previousBoneTexture=null}}fromJSON(a,b){this.uuid=a.uuid;let c=a.bones,d=a.boneInverses,e=c.length;for(let a=0;a<e;++a){let g,h,f=c[a],e=b[f];if(e===void 0){warn("Skeleton: No bone found with UUID:",f);e=new Um}this.bones.push(e);this.boneInverses.push((g=ce(),(h=d[a],g).fromArray(h)))}this.init();return this}toJSON(){let a=[],b=[],c={metadata:{version:4.7,type:"Skeleton",generator:"Skeleton.toJSON"},bones:a,boneInverses:b,uuid:this.uuid},d=this.bones,e=this.boneInverses,f=d.length;for(let c=0;c<f;++c){a.push(d[c].uuid);b.push(e[c].toArray())}return c}},Xm=class Curve{constructor(){this.type="Curve";this.arcLengthDivisions=200;this.needsUpdate=!1;this.cacheArcLengths=null}getPointAt(a,b){let c=this,d=c.getUtoTmapping(a);return c.getPoint(d,b)}getPoints(a=void 0){let d=a===void 0?5:a,b=this,c=[];for(let a=0;a<=d;++a)c.push(b.getPoint(a/d));return c}getSpacedPoints(a=void 0){let d=a===void 0?5:a,b=this,c=[];for(let a=0;a<=d;++a)c.push(b.getPointAt(a/d));return c}getLength(){let a=this.getLengths();return a[a.length-1]}getLengths(a=void 0){if(a===void 0)a=this.arcLengthDivisions;let f=this.cacheArcLengths;if(f&&f.length===a+1&&!this.needsUpdate)return f;this.needsUpdate=!1;let b=this,c=[],d=b.getPoint(0),e=0;c.push(0);for(let f=1;f<=a;++f){let g=b.getPoint(f/a);e=e+g.distanceTo(d);c.push(e);d=g}this.cacheArcLengths=c;return c}updateArcLengths(){this.needsUpdate=!0;this.getLengths()}getUtoTmapping(a,b=null){let c=this.getLengths(),j=c.length,d;if(b)d=b;else d=a*c[j-1];let e=0,f=j-1,g=0;while(e<=f){g=Math.floor(e+(f-e)/2);let a=c[g]-d;if(a<0)e=g+1;else if(a>0)f=g-1;else{f=g;break}}g=f;let h=c[g];if(h==d)return g/(j-1);return(g+(d-h)/(c[g+1]-h))/(j-1)}getTangentAt(a,b){let c=this,d=c.getUtoTmapping(a);return c.getTangent(d,b)}computeFrenetFrames(a,b=!1){let c=this,d=new pe,e=[],f=[],g=[],h=new pe,i=ce();for(let b=0;b<=a;++b){let f,d=b/a;e[b]=c.getTangentAt((f=new pe,d),f)}let j=new pe,k=new pe;f[0]=j;g[0]=k;let l=e[0],m=17976931348623157e292,n=Math.abs(l.x),o=Math.abs(l.y),q=Math.abs(l.z);if(n<=m){m=n;d.set(1,0,0)}if(o<=m){m=o;d.set(0,1,0)}if(q<=m)d.set(0,0,1);h.crossVectors(l,d).normalize();j.crossVectors(l,h);k.crossVectors(l,j);let r=l,s=j,t=k;for(let b=1;b<=a;++b){let a=s.clone(),c=t.clone();f[b]=a;g[b]=c;let d=e[b];h.crossVectors(r,d);if(h.length()>2220446049250313e-31){let c;h.normalize();let b=Math.acos(p((c=r,c.dot(d)),-1,1));a.applyMatrix4(i.makeRotationAxis(h,b))}c.crossVectors(d,a);r=d;s=a;t=c}if(b===!0){let b=f[a],c=Math.acos(p(j.dot(b),-1,1));c=c/a;if(l.dot(h.crossVectors(j,b))>0)c=-c;for(let b=1;b<=a;++b){let a=e[b],d=f[b],h=g[b];d.applyMatrix4(i.makeRotationAxis(a,c*b));h.crossVectors(a,d)}}return{tangents:e,normals:f,binormals:g}}clone(){let a=this;return new a.constructor().copy(a)}copy(a){Ym(this,a);return this}toJSON(){return Zm(this)}fromJSON(a){$m(this,a);return this}},Ym=(a,b)=>{a.arcLengthDivisions=b.arcLengthDivisions;a.cacheArcLengths=null},Zm=a=>({metadata:{version:4.7,type:"Curve",generator:"Curve.toJSON"},arcLengthDivisions:a.arcLengthDivisions,type:a.type}),$m=(a,b)=>{a.arcLengthDivisions=b.arcLengthDivisions;a.cacheArcLengths=null},an=(a,b,c,d)=>{let e=1-a;return e*e*b+2*(1-a)*a*c+a*a*d},bn=(a,b,c,d,e)=>{let f=1-a;return f*f*f*b+3*f*f*a*c+3*(1-a)*a*a*d+a*a*a*e},cn=class EllipseCurve extends Xm{constructor(a=0,b=0,c=1,d=1,e=0,f=6.283185307179586,g=!1,h=0){super();this.isEllipseCurve=!1;this.aX=0;this.aY=0;this.xRadius=0;this.yRadius=0;this.aStartAngle=0;this.aEndAngle=0;this.aClockwise=null;this.aRotation=0;this.isEllipseCurve=!0;this.type="EllipseCurve";this.aX=a;this.aY=b;this.xRadius=c;this.yRadius=d;this.aStartAngle=e;this.aEndAngle=f;this.aClockwise=g;this.aRotation=h}getPoint(a,b=void 0){let c=this.aEndAngle-this.aStartAngle,f=Math.abs(c)<2220446049250313e-31;while(c<0)c=c+6.283185307179586;while(c>6.283185307179586)c=c-6.283185307179586;if(c<2220446049250313e-31)if(f)c=0;else c=6.283185307179586;if(this.aClockwise===!0&&!f)if(c==6.283185307179586)c=-6.283185307179586;else c=c-6.283185307179586;let g=this.aStartAngle+a*c,d=this.aX+this.xRadius*Math.cos(g),e=this.aY+this.yRadius*Math.sin(g),h=this.aRotation;if(h!=0){let a=Math.cos(h),b=Math.sin(h),c=d-this.aX,f=e-this.aY;d=c*a-f*b+this.aX;e=c*b+f*a+this.aY}return b===void 0?new S(d,e):b.set(d,e)}copy(a){Ym(this,a);this.aX=a.aX;this.aY=a.aY;this.xRadius=a.xRadius;this.yRadius=a.yRadius;this.aStartAngle=a.aStartAngle;this.aEndAngle=a.aEndAngle;this.aClockwise=a.aClockwise;this.aRotation=a.aRotation;return this}toJSON(){let a=Zm(this);a.aX=this.aX;a.aY=this.aY;a.xRadius=this.xRadius;a.yRadius=this.yRadius;a.aStartAngle=this.aStartAngle;a.aEndAngle=this.aEndAngle;a.aClockwise=this.aClockwise;a.aRotation=this.aRotation;return a}fromJSON(a){$m(this,a);this.aX=a.aX;this.aY=a.aY;this.xRadius=a.xRadius;this.yRadius=a.yRadius;this.aStartAngle=a.aStartAngle;this.aEndAngle=a.aEndAngle;this.aClockwise=a.aClockwise;this.aRotation=a.aRotation;return this}},dn=class ArcCurve extends cn{constructor(a,b,c,d,e,f){super(a,b,c,c,d,e,f);this.isArcCurve=!1;this.isArcCurve=!0;this.type="ArcCurve"}},en=class LineCurve extends Xm{constructor(a=void 0,b){if(a===void 0)a=new S;if(b===void 0)b=new S;super();this.isLineCurve=!1;this.v1=null;this.v2=null;this.isLineCurve=!0;this.type="LineCurve";this.v1=a;this.v2=b}getPoint(a,b=void 0){if(b===void 0){let c=this.v1,d=this.v2;if(a===1){let a=new S;a.x=d.x;a.y=d.y;return a}return new S((d.x-c.x)*a+c.x,(d.y-c.y)*a+c.y)}if(a===1)b.copy(this.v2);else{b.copy(this.v2).sub(this.v1);b.multiplyScalar(a).add(this.v1)}return b}getPointAt(a,b){return this.getPoint(a,b)}getTangent(a,b=void 0){if(b===void 0)b=new S;return b.subVectors(this.v2,this.v1).normalize()}getTangentAt(a,b){return this.getTangent(a,b)}copy(a){let c,e;Ym(this,a);let b=this.v1;(c=a.v1,b).copy(c);let d=this.v2;(e=a.v2,d).copy(e);return this}toJSON(){let a=Zm(this);a.v1=this.v1.toArray();a.v2=this.v2.toArray();return a}fromJSON(a){let c,e;$m(this,a);let b=this.v1;(c=a.v1,b).fromArray(c);let d=this.v2;(e=a.v2,d).fromArray(e);return this}},fn=class LineCurve3 extends Xm{constructor(a=void 0,b){if(a===void 0)a=new pe;if(b===void 0)b=new pe;super();this.isLineCurve3=!1;this.v1=null;this.v2=null;this.isLineCurve3=!0;this.type="LineCurve3";this.v1=a;this.v2=b}getPoint(a,b=void 0){if(b===void 0){let c=this.v1,d=this.v2;if(a===1){let a=new pe;a.x=d.x;a.y=d.y;a.z=d.z;return a}return new pe((d.x-c.x)*a+c.x,(d.y-c.y)*a+c.y,(d.z-c.z)*a+c.z)}if(a===1)b.copy(this.v2);else{b.copy(this.v2).sub(this.v1);b.multiplyScalar(a).add(this.v1)}return b}getPointAt(a,b){return this.getPoint(a,b)}getTangent(a,b=void 0){if(b===void 0)b=new pe;return b.subVectors(this.v2,this.v1).normalize()}getTangentAt(a,b){return this.getTangent(a,b)}copy(a){let c,e;Ym(this,a);let b=this.v1;(c=a.v1,b).copy(c);let d=this.v2;(e=a.v2,d).copy(e);return this}toJSON(){let a=Zm(this);a.v1=this.v1.toArray();a.v2=this.v2.toArray();return a}fromJSON(a){let c,e;$m(this,a);let b=this.v1;(c=a.v1,b).fromArray(c);let d=this.v2;(e=a.v2,d).fromArray(e);return this}},gn=class QuadraticBezierCurve extends Xm{constructor(a=void 0,b,c){if(a===void 0)a=new S;if(b===void 0)b=new S;if(c===void 0)c=new S;super();this.isQuadraticBezierCurve=!1;this.v0=null;this.v1=null;this.v2=null;this.isQuadraticBezierCurve=!0;this.type="QuadraticBezierCurve";this.v0=a;this.v1=b;this.v2=c}getPoint(a,b=void 0){let e=this.v0,f=this.v1,g=this.v2,c=an(a,e.x,f.x,g.x),d=an(a,e.y,f.y,g.y);return b===void 0?new S(c,d):(b.set(c,d),b)}copy(a){let c,e,g;Ym(this,a);let b=this.v0;(c=a.v0,b).copy(c);let d=this.v1;(e=a.v1,d).copy(e);let f=this.v2;(g=a.v2,f).copy(g);return this}toJSON(){let a=Zm(this);a.v0=this.v0.toArray();a.v1=this.v1.toArray();a.v2=this.v2.toArray();return a}fromJSON(a){let c,e,g;$m(this,a);let b=this.v0;(c=a.v0,b).fromArray(c);let d=this.v1;(e=a.v1,d).fromArray(e);let f=this.v2;(g=a.v2,f).fromArray(g);return this}},hn=class QuadraticBezierCurve3 extends Xm{constructor(a=void 0,b,c){if(a===void 0)a=new pe;if(b===void 0)b=new pe;if(c===void 0)c=new pe;super();this.isQuadraticBezierCurve3=!1;this.v0=null;this.v1=null;this.v2=null;this.isQuadraticBezierCurve3=!0;this.type="QuadraticBezierCurve3";this.v0=a;this.v1=b;this.v2=c}getPoint(a,b=void 0){let f=this.v0,g=this.v1,h=this.v2,c=an(a,f.x,g.x,h.x),d=an(a,f.y,g.y,h.y),e=an(a,f.z,g.z,h.z);return b===void 0?new pe(c,d,e):(b.set(c,d,e),b)}copy(a){let c,e,g;Ym(this,a);let b=this.v0;(c=a.v0,b).copy(c);let d=this.v1;(e=a.v1,d).copy(e);let f=this.v2;(g=a.v2,f).copy(g);return this}toJSON(){let a=Zm(this);a.v0=this.v0.toArray();a.v1=this.v1.toArray();a.v2=this.v2.toArray();return a}fromJSON(a){let c,e,g;$m(this,a);let b=this.v0;(c=a.v0,b).fromArray(c);let d=this.v1;(e=a.v1,d).fromArray(e);let f=this.v2;(g=a.v2,f).fromArray(g);return this}},jn=class CubicBezierCurve extends Xm{constructor(a=void 0,b,c,d){if(a===void 0)a=new S;if(b===void 0)b=new S;if(c===void 0)c=new S;if(d===void 0)d=new S;super();this.isCubicBezierCurve=!1;this.v0=null;this.v1=null;this.v2=null;this.v3=null;this.isCubicBezierCurve=!0;this.type="CubicBezierCurve";this.v0=a;this.v1=b;this.v2=c;this.v3=d}getPoint(a,b=void 0){let e=this.v0,f=this.v1,g=this.v2,h=this.v3,c=bn(a,e.x,f.x,g.x,h.x),d=bn(a,e.y,f.y,g.y,h.y);return b===void 0?new S(c,d):(b.set(c,d),b)}copy(a){let c,e,g,i;Ym(this,a);let b=this.v0;(c=a.v0,b).copy(c);let d=this.v1;(e=a.v1,d).copy(e);let f=this.v2;(g=a.v2,f).copy(g);let h=this.v3;(i=a.v3,h).copy(i);return this}toJSON(){let a=Zm(this);a.v0=this.v0.toArray();a.v1=this.v1.toArray();a.v2=this.v2.toArray();a.v3=this.v3.toArray();return a}fromJSON(a){let c,e,g,i;$m(this,a);let b=this.v0;(c=a.v0,b).fromArray(c);let d=this.v1;(e=a.v1,d).fromArray(e);let f=this.v2;(g=a.v2,f).fromArray(g);let h=this.v3;(i=a.v3,h).fromArray(i);return this}},kn=class CubicBezierCurve3 extends Xm{constructor(a=void 0,b,c,d){if(a===void 0)a=new pe;if(b===void 0)b=new pe;if(c===void 0)c=new pe;if(d===void 0)d=new pe;super();this.isCubicBezierCurve3=!1;this.v0=null;this.v1=null;this.v2=null;this.v3=null;this.isCubicBezierCurve3=!0;this.type="CubicBezierCurve3";this.v0=a;this.v1=b;this.v2=c;this.v3=d}getPoint(a,b=void 0){let f=this.v0,g=this.v1,h=this.v2,i=this.v3,c=bn(a,f.x,g.x,h.x,i.x),d=bn(a,f.y,g.y,h.y,i.y),e=bn(a,f.z,g.z,h.z,i.z);return b===void 0?new pe(c,d,e):(b.set(c,d,e),b)}copy(a){let c,e,g,i;Ym(this,a);let b=this.v0;(c=a.v0,b).copy(c);let d=this.v1;(e=a.v1,d).copy(e);let f=this.v2;(g=a.v2,f).copy(g);let h=this.v3;(i=a.v3,h).copy(i);return this}toJSON(){let a=Zm(this);a.v0=this.v0.toArray();a.v1=this.v1.toArray();a.v2=this.v2.toArray();a.v3=this.v3.toArray();return a}fromJSON(a){let c,e,g,i;$m(this,a);let b=this.v0;(c=a.v0,b).fromArray(c);let d=this.v1;(e=a.v1,d).fromArray(e);let f=this.v2;(g=a.v2,f).fromArray(g);let h=this.v3;(i=a.v3,h).fromArray(i);return this}},ln=class SplineCurve extends Xm{constructor(a=[]){super();this.isSplineCurve=!1;this.points=null;this.isSplineCurve=!0;this.type="SplineCurve";this.points=a}getPoint(a,b=void 0){let o=this.points,p=o.length,q=(p-1)*a,c=Math.floor(q),r=q-c,d=c-1;if(c==0)d=c;let e=c+1;if(c>p-2)e=p-1;let f=c+2;if(c>p-3)f=p-1;let s=o[d],t=o[c],u=o[e],v=o[f],w=r*r,x=r*w,g=s.x,h=t.x,i=u.x,j=v.x,k=s.y,l=t.y,m=u.y,n=v.y,y=(i-g)*.5,z=(j-h)*.5,A=(m-k)*.5,B=(n-l)*.5,C=(2*h-2*i+y+z)*x+(-3*h+3*i-2*y-z)*w+y*r+h,D=(2*l-2*m+A+B)*x+(-3*l+3*m-2*A-B)*w+A*r+l;return b===void 0?new S(C,D):(b.set(C,D),b)}copy(a){Ym(this,a);let b=[];this.points=b;let c=a.points,d=c.length;for(let a=0;a<d;++a)b.push(c[a].clone());return this}toJSON(){let a=Zm(this),b=[];a.points=b;let c=this.points,d=c.length;for(let a=0;a<d;++a)b.push(c[a].toArray());return a}fromJSON(a){$m(this,a);let b=[];this.points=b;let c=a.points,d=c.length;for(let a=0;a<d;++a){let d,e;b.push((d=new S,(e=c[a],d).fromArray(e)))}return this}},mn=class CatmullRomCurve3 extends Xm{constructor(a=[],b=!1,c="centripetal",d=.5){super();this.isCatmullRomCurve3=!1;this.points=null;this.closed=null;this.curveType=null;this.tension=0;this.isCatmullRomCurve3=!0;this.type="CatmullRomCurve3";this.points=a;this.closed=b;this.curveType=c;this.tension=d}getPoint(a,b=void 0){let h=this.points,i=h.length,c=!!this.closed,j=(i-(c?0:1))*a,d=Math.floor(j),e=j-d,f;if(c){if(!(d>0))d=d+(Math.floor(Math.abs(d)/i)+1)*i}else if(e==0&&d==i-1){d=i-2;e=1}if(c||d>0)f=h[(d-1)%i];else{let b,a=sn.subVectors(h[0],h[1]);(b=h[0],a).add(b);f=sn}let k=h[d%i],l=h[(d+1)%i],g;if(c||d+2<i)g=h[(d+2)%i];else{let b,a=rn.subVectors(h[i-1],h[i-2]);(b=h[i-1],a).add(b);g=rn}let m=this.curveType;if(m==="centripetal"||m==="chordal"){let a=.25;if(m==="chordal")a=.5;let b=Math.pow(f.distanceToSquared(k),a),c=Math.pow(k.distanceToSquared(l),a),d=Math.pow(l.distanceToSquared(g),a);if(c<1e-4)c=1;if(b<1e-4)b=c;if(d<1e-4)d=c;pn(qn,0,f.x,k.x,l.x,g.x,b,c,d);pn(qn,4,f.y,k.y,l.y,g.y,b,c,d);pn(qn,8,f.z,k.z,l.z,g.z,b,c,d)}else if(m==="catmullrom"){let a=this.tension;on(qn,0,f.x,k.x,l.x,g.x,a);on(qn,4,f.y,k.y,l.y,g.y,a);on(qn,8,f.z,k.z,l.z,g.z,a)}let n=e*e,o=n*e,p=qn[0]+qn[1]*e+qn[2]*n+qn[3]*o,q=qn[4]+qn[5]*e+qn[6]*n+qn[7]*o,r=qn[8]+qn[9]*e+qn[10]*n+qn[11]*o;return b===void 0?new pe(p,q,r):(b.set(p,q,r),b)}copy(a){Ym(this,a);let b=[];this.points=b;let c=a.points,d=c.length;for(let a=0;a<d;++a)b.push(c[a].clone());this.closed=a.closed;this.curveType=a.curveType;this.tension=a.tension;return this}toJSON(){let a=Zm(this),b=[];a.points=b;let c=this.points,d=c.length;for(let a=0;a<d;++a)b.push(c[a].toArray());a.closed=this.closed;a.curveType=this.curveType;a.tension=this.tension;return a}fromJSON(a){$m(this,a);let b=[];this.points=b;let c=a.points,d=c.length;for(let a=0;a<d;++a){let d,e;b.push((d=new pe,(e=c[a],d).fromArray(e)))}this.closed=a.closed;this.curveType=a.curveType;this.tension=a.tension;return this}},nn=(a,b,c,d,e,f)=>{a[b]=c;a[b+1]=e;a[b+2]=-3*c+3*d-2*e-f;a[b+3]=2*c-2*d+e+f},on=(a,b,c,d,e,f,g)=>{nn(a,b,d,e,g*(e-c),g*(f-d))},pn=(a,b,c,d,e,f,g,h,i)=>{let j=(d-c)/g-(e-c)/(g+h)+(e-d)/h,k=(e-d)/h-(f-d)/(h+i)+(f-e)/i;j=j*h;k=k*h;nn(a,b,d,e,j,k)},tn=a=>{if((jo.length|0)<a)jo=new Float64Array(a+(a>>1)|0);return jo},un=a=>{if((ko.length|0)<a)ko=new Int32Array(a+(a>>1)|0);return ko},vn=()=>lo,wn=(a,b,c)=>{lo[mo]=a;lo[mo+1|0]=b;lo[mo+2|0]=c;mo=mo+3|0},xn=(a,b)=>{$n=0;mo=0;let h=((a>>1)*3|0)+(b*6|0)|0;if(h>Zn){let a=Zn*2|0;if(a<h)a=h;_n=new Int32Array(a);ao=new Float64Array(a);bo=new Float64Array(a);co=new Int32Array(a);eo=new Int32Array(a);fo=new Int32Array(a);go=new Int32Array(a);ho=new Int32Array(a);io=new Uint8Array(a);Zn=a}if((lo.length|0)<h)lo=new Int32Array(h);let i=b>0,c=a;if(i)c=ko[0]*2|0;let d=yn(0,c,!0);if(d==-1||eo[d]==co[d])return 0;let e=0,f=0,g=0;if(i){let c;{let e=d,f=new Int32Array(b);for(let c=0;c<b;++c){let g=ko[c]*2|0,d=a;if(c<b-1)d=ko[c+1]*2|0;let e=yn(g,d,!1);if(e==-1)throw new TypeError("Cannot read properties of undefined (reading 'next')");if(e==eo[e])io[e]=1;f[c]=In(e)}if(b>1){let a=[];for(let c=0;c<b;++c)a.push(f[c]);a.sort((a,b)=>{let c=ao[a]-ao[b];if(c==0){c=bo[a]-bo[b];if(c==0){let d=eo[a],e=eo[b];c=(bo[d]-bo[a])/(ao[d]-ao[a])-(bo[e]-bo[b])/(ao[e]-ao[b])}}return c});for(let c=0;c<b;++c)f[c]=a[c]}for(let a=0;a<b;++a)e=En(f[a],e);c=e}d=c}if(a>160){e=jo[0];f=jo[1];let a=e,b=f;for(let d=2;d<c;d=d+2|0){let c=jo[d],g=jo[d+1];if(c<e)e=c;if(g<f)f=g;if(c>a)a=c;if(g>b)b=g}g=Math.max(a-e,b-f);if(g!=0)g=32767/g;else g=0}An(d,e,f,g,g!=0&&g==g,0);return mo},yn=(a,b,c)=>{let d=-1;if(c==Yn(a,b)>0){for(let c=a;c<b;c=c+2|0)d=Vn(c/2|0,jo[c],jo[c+1],d)}else{for(let c=b-2|0;c>=a;c=c-2|0)d=Vn(c/2|0,jo[c],jo[c+1|0],d)}if(d!=-1&&Nn(d,eo[d])){Wn(d);d=eo[d]}return d},zn=(a,b)=>{if(a==-1)return a;let c=b;if(b==-1)c=a;let d=a,e=!1;while(!0){e=!1;if(io[d]==0&&(Nn(d,eo[d])||Mn(co[d],d,eo[d])==0)){Wn(d);d=co[d];c=d;if(d==eo[d])break;e=!0}else d=eo[d];if(!(e||d!=c))break}return c},An=(a,b,c,d,e,f)=>{if(a==-1)return;let g=a;if(f==0&&e){let e=g,a=e;while(!0){if(ho[a]==0)ho[a]=Hn(ao[a],bo[a],b,c,d);fo[a]=co[a];go[a]=eo[a];a=eo[a];if(a==e)break}go[fo[a]]=-1;fo[a]=-1;{let f=ho,g=fo,h=go,b=a,c=0,d=1;while(!0){let a=b,e=-1;b=-1;let i=-1;c=0;while(a!=-1){c=c+1|0;let j=a,k=0;for(let a=0;a<d;++a){k=k+1|0;j=h[j];if(j==-1)break}let l=d;while(k>0||l>0&&j!=-1){if(k!=0&&(l==0||j==-1||f[a]<=f[j])){e=a;a=h[a];k=k-1|0}else{e=j;j=h[j];l=l-1|0}if(i!=-1)h[i]=e;else b=e;g[e]=i;i=e}a=j}h[i]=-1;d=d*2|0;if(!(c>1))break}}}let h=g;while(co[g]!=eo[g]){let i=co[g],j=eo[g],a=!1;if(e)a=Cn(g,b,c,d);else a=Bn(g);if(a){wn(_n[i],_n[g],_n[j]);Wn(g);g=eo[j];h=eo[j];continue}g=j;if(j==h){if(f==0)An(zn(g,-1),b,c,d,e,1);else if(f==1){let h=zn(g,-1),a=h,f=h;while(!0){let b=co[f],c=eo[eo[f]];if(!Nn(b,c)&&On(b,f,eo[f],c)&&Sn(b,c)&&Sn(c,b)){wn(_n[b],_n[f],_n[c]);Wn(f);Wn(eo[f]);f=c;a=c}f=eo[f];if(f==a)break}g=zn(f,-1);An(g,b,c,d,e,2)}else Dn(g,b,c,d,e);break}}},Bn=a=>{let g=ao,h=bo,i=eo,j=co,k=j[a],l=i[a],m=g[k],n=g[a],o=g[l],p=h[k],q=h[a],r=h[l];if((q-p)*(o-n)-(n-m)*(r-q)>=0)return!1;let b=Math.min(Math.min(m,n),o),c=Math.min(Math.min(p,q),r),d=Math.max(Math.max(m,n),o),e=Math.max(Math.max(p,q),r),f=i[l];while(f!=k){{let a=g[f],k=h[f];if(a>=b&&a<=d&&k>=c&&k<=e&&!(m==a&&p==k)&&(o-a)*(p-k)>=(m-a)*(r-k)&&(m-a)*(q-k)>=(n-a)*(p-k)&&(n-a)*(r-k)>=(o-a)*(q-k)){let b=j[f],c=i[f];if((k-h[b])*(g[c]-a)-(a-g[b])*(h[c]-k)>=0)return!1}}f=i[f]}return!0},Cn=(a,b,c,d)=>{let m=ao,n=bo,o=eo,p=co,q=ho,r=fo,s=go,t=p[a],u=o[a],v=m[t],w=m[a],x=m[u],y=n[t],z=n[a],A=n[u];if((z-y)*(x-w)-(w-v)*(A-z)>=0)return!1;let e=Math.min(Math.min(v,w),x),f=Math.min(Math.min(y,z),A),g=Math.max(Math.max(v,w),x),h=Math.max(Math.max(y,z),A),i=Hn(e,f,b,c,d),j=Hn(g,h,b,c,d),k=r[a],l=s[a];while(k!=-1&&q[k]>=i&&l!=-1&&q[l]<=j){{let a=m[k],b=n[k];if(a>=e&&a<=g&&b>=f&&b<=h&&k!=t&&k!=u&&!(v==a&&y==b)&&(x-a)*(y-b)>=(v-a)*(A-b)&&(v-a)*(z-b)>=(w-a)*(y-b)&&(w-a)*(A-b)>=(x-a)*(z-b)){let c=p[k],d=o[k];if((b-n[c])*(m[d]-a)-(a-m[c])*(n[d]-b)>=0)return!1}}k=r[k];{let a=m[l],b=n[l];if(a>=e&&a<=g&&b>=f&&b<=h&&l!=t&&l!=u&&!(v==a&&y==b)&&(x-a)*(y-b)>=(v-a)*(A-b)&&(v-a)*(z-b)>=(w-a)*(y-b)&&(w-a)*(A-b)>=(x-a)*(z-b)){let c=p[l],d=o[l];if((b-n[c])*(m[d]-a)-(a-m[c])*(n[d]-b)>=0)return!1}}l=s[l]}while(k!=-1&&q[k]>=i){{let a=m[k],b=n[k];if(a>=e&&a<=g&&b>=f&&b<=h&&k!=t&&k!=u&&!(v==a&&y==b)&&(x-a)*(y-b)>=(v-a)*(A-b)&&(v-a)*(z-b)>=(w-a)*(y-b)&&(w-a)*(A-b)>=(x-a)*(z-b)){let c=p[k],d=o[k];if((b-n[c])*(m[d]-a)-(a-m[c])*(n[d]-b)>=0)return!1}}k=r[k]}while(l!=-1&&q[l]<=j){{let a=m[l],b=n[l];if(a>=e&&a<=g&&b>=f&&b<=h&&l!=t&&l!=u&&!(v==a&&y==b)&&(x-a)*(y-b)>=(v-a)*(A-b)&&(v-a)*(z-b)>=(w-a)*(y-b)&&(w-a)*(A-b)>=(x-a)*(z-b)){let c=p[l],d=o[l];if((b-n[c])*(m[d]-a)-(a-m[c])*(n[d]-b)>=0)return!1}}l=s[l]}return!0},Dn=(a,b,c,d,e)=>{let f=a;while(!0){let g=eo[eo[f]];while(g!=co[f]){if(_n[f]!=_n[g]&&(_n[eo[f]]!=_n[g]&&_n[co[f]]!=_n[g]&&!Rn(f,g)&&(Sn(f,g)&&Sn(g,f)&&Tn(f,g)&&(Kn(Mn(co[f],f,co[g]))||Kn(Mn(f,co[g],g)))||Nn(f,g)&&Mn(co[f],f,eo[f])>0&&Mn(co[g],g,eo[g])>0))){let a=Un(f,g);f=zn(f,eo[f]);a=zn(a,eo[a]);An(f,b,c,d,e,0);An(a,b,c,d,e,0);return}g=eo[g]}f=eo[f];if(f==a)break}},En=(a,b)=>{let c=Fn(a,b);if(c==-1)return b;let d=Un(c,a);zn(d,eo[d]);return zn(c,eo[c])},Fn=(a,b)=>{let i=ao,j=bo,k=eo,c=b,l=i[a],m=j[a],d=-1/0,e=-1;if(l==i[b]&&m==j[c])return c;while(!0){let a=k[c];if(l==i[a]&&m==j[a])return a;else if(m<=j[c]&&m>=j[a]&&j[a]!=j[c]){let b=i[c]+(m-j[c])*(i[a]-i[c])/(j[a]-j[c]);if(b<=l&&b>d){d=b;if(i[c]<i[a])e=c;else e=a;if(b==l)return e}}c=a;if(a==b)break}if(e==-1)return-1;let n=e,o=i[e],p=j[e],f=1/0,g=d,h=l;if(m<p){g=l;h=d}c=e;while(!0){let b=i[c],d=j[c];if(l>=b&&b>=o&&l!=b&&Jn(g,m,o,p,h,m,b,d)){let g=Math.abs(m-d)/(l-b);if(Sn(c,a)&&(g<f||g==f&&(b>i[e]||b==i[e]&&(Mn(co[e],e,co[c])<0&&Mn(eo[c],e,eo[e])<0)))){e=c;f=g}}c=k[c];if(c==n)break}return e},Hn=(a,b,c,d,e)=>{let f=(a-c)*e|0,g=(b-d)*e|0;f=(f|f<<8)&16711935;f=(f|f<<4)&252645135;f=(f|f<<2)&858993459;f=(f|f<<1)&1431655765;g=(g|g<<8)&16711935;g=(g|g<<4)&252645135;g=(g|g<<2)&858993459;g=(g|g<<1)&1431655765;return f|g<<1},In=a=>{let b=a,c=a;while(!0){if(ao[b]<ao[c]||ao[b]==ao[c]&&bo[b]<bo[c])c=b;b=eo[b];if(b==a)break}return c},Jn=(a,b,c,d,e,f,g,h)=>(e-g)*(b-h)>=(a-g)*(f-h)&&(a-g)*(d-h)>=(c-g)*(b-h)&&(c-g)*(f-h)>=(e-g)*(d-h),Kn=a=>a!=0&&a==a,Mn=(a,b,c)=>(bo[b]-bo[a])*(ao[c]-ao[b])-(ao[b]-ao[a])*(bo[c]-bo[b]),Nn=(a,b)=>ao[a]==ao[b]&&bo[a]==bo[b],On=(a,b,c,d)=>{let e=Qn(Mn(a,b,c)),f=Qn(Mn(a,b,d)),g=Qn(Mn(c,d,a)),h=Qn(Mn(c,d,b));return e!=f&&g!=h||(e==0&&Pn(a,c,b)?!0:f==0&&Pn(a,d,b)?!0:g==0&&Pn(c,a,d)?!0:h==0&&Pn(c,b,d)?!0:!1)},Pn=(a,b,c)=>{let d=ao[b],e=bo[b];return d<=Math.max(ao[a],ao[c])&&d>=Math.min(ao[a],ao[c])&&e<=Math.max(bo[a],bo[c])&&e>=Math.min(bo[a],bo[c])},Qn=a=>a>0?1:a<0?-1:0,Rn=(a,b)=>{let d=ao,e=bo,f=_n,g=eo,h=f[a],i=f[b],j=d[a],k=e[a],l=d[b],m=e[b],c=a;while(!0){let n=g[c],o=f[c],p=f[n];if(o!=h&&p!=h&&o!=i&&p!=i){let o=d[c],p=e[c],q=d[n],r=e[n],f=Qn((r-p)*(j-q)-(q-o)*(k-r)),g=Qn((r-p)*(l-q)-(q-o)*(m-r)),h=Qn((m-k)*(o-l)-(l-j)*(p-m)),i=Qn((m-k)*(q-l)-(l-j)*(r-m));if(f!=g&&h!=i)return!0;if(f==0&&Pn(c,a,n))return!0;if(g==0&&Pn(c,b,n))return!0;if(h==0&&Pn(a,c,b))return!0;if(i==0&&Pn(a,n,b))return!0}c=n;if(n==a)break}return!1},Sn=(a,b)=>Mn(co[a],a,eo[a])<0?Mn(a,b,eo[a])>=0&&Mn(a,co[a],b)>=0:Mn(a,b,co[a])<0||Mn(a,eo[a],b)<0,Tn=(a,b)=>{let e=ao,f=bo,c=a,d=!1,g=(e[a]+e[b])/2,h=(f[a]+f[b])/2;while(!0){let b=eo[c];if(f[c]>h!=f[b]>h&&f[b]!=f[c]&&g<(e[b]-e[c])*(h-f[c])/(f[b]-f[c])+e[c])d=!d;c=b;if(b==a)break}return d},Un=(a,b)=>{let c=Xn(_n[a],ao[a],bo[a]),d=Xn(_n[b],ao[b],bo[b]),e=eo[a],f=co[b];eo[a]=b;co[b]=a;eo[c]=e;co[e]=c;eo[d]=c;co[c]=d;eo[f]=d;co[d]=f;return d},Vn=(a,b,c,d)=>{let e=Xn(a,b,c);if(d==-1){co[e]=e;eo[e]=e}else{eo[e]=eo[d];co[e]=d;co[eo[d]]=e;eo[d]=e}return e},Wn=a=>{co[eo[a]]=co[a];eo[co[a]]=eo[a];if(fo[a]!=-1)go[fo[a]]=go[a];if(go[a]!=-1)fo[go[a]]=fo[a]},Xn=(a,b,c)=>{let d=$n;$n=$n+1|0;_n[d]=a;ao[d]=b;bo[d]=c;co[d]=-1;eo[d]=-1;ho[d]=0;fo[d]=-1;go[d]=-1;io[d]=0;return d},Yn=(a,b)=>{let c=0,d=b-2|0;for(let e=a;e<b;e=e+2|0){c=c+(jo[d]-jo[e])*(jo[e+1]+jo[d+1|0]);d=e}return c},oo=a=>{let d=a.length,b=0,c=a[d-1];for(let e=0;e<d;++e){let d=a[e];b=b+(c.x*d.y-d.x*c.y);c=d}return b*.5},po=a=>{let b=a.length;if(b>2&&a[b-1].equals(a[0]))a.pop()},qo=(a,b,c)=>{let d=b,e=c.length;for(let b=0;b<e;++b){let e=c[b];a[d]=e.x;a[d+1|0]=e.y;d=d+2|0}return d},no=class ShapeUtils{},so=class CurvePath extends Xm{constructor(){super();this.curves=null;this.autoClose=null;this.cacheLengths=null;this.type="CurvePath";this.curves=[];this.autoClose=!1;this.cacheLengths=null}add(a){this.curves.push(a)}closePath(){let c=this.curves,a=c[0].getPoint(0),b=c[c.length-1].getPoint(1);if(!a.equals(b))if(a.isVector2===!0)c.push(new en(b,a));else c.push(new fn(b,a));return this}getPoint(a,b){let c=this,d=a*c.getLength(),e=c.getCurveLengths(),f=e.length;for(let a=0;a<f;++a){let c=e[a];if(c>=d){let e=c-d,g=this.curves[a],f=g.getLength(),h=f===0?0:1-e/f;return g.getPointAt(h,b)}}return null}getLength(){let a=this.getCurveLengths();return a[a.length-1]}updateArcLengths(){this.needsUpdate=!0;this.cacheLengths=null;this.getCurveLengths()}getCurveLengths(){let c=this.cacheLengths,d=this.curves;if(c&&c.length===d.length)return c;let a=[],b=0,e=d.length;for(let c=0;c<e;++c){b=b+d[c].getLength();a.push(b)}this.cacheLengths=a;return a}getSpacedPoints(a=void 0){let d=a===void 0?40:a,b=this,c=[];for(let a=0;a<=d;++a)c.push(b.getPoint(a/d));if(this.autoClose)c.push(c[0]);return c}getPoints(a=void 0){let d=a===void 0?12:a,b=[],c,e=this.curves;for(let a=0;a<e.length;++a){let h=e[a],f=d;if(h.isEllipseCurve)f=d*2;else if(h.isLineCurve||h.isLineCurve3)f=1;else if(h.isSplineCurve)f=d*h.points.length;let g=h.getPoints(f);for(let a=0;a<g.length;++a){let d=g[a];if(!(c&&c.equals(d))){b.push(d);c=d}}}let f=b.length;if(this.autoClose&&f>1&&!b[f-1].equals(b[0]))b.push(b[0]);return b}copy(a){wo(this,a);return this}toJSON(){return xo(this)}fromJSON(a){yo(this,a);return this}},wo=(a,b)=>{Ym(a,b);let c=[];a.curves=c;let d=b.curves,e=d.length;for(let a=0;a<e;++a)c.push(d[a].clone());a.autoClose=b.autoClose;a.cacheLengths=null},xo=a=>{let b=Zm(a);b.autoClose=a.autoClose;let c=[];b.curves=c;let d=a.curves,e=d.length;for(let a=0;a<e;++a)c.push(d[a].toJSON());return b},yo=(a,b)=>{$m(a,b);a.autoClose=b.autoClose;let c=[];a.curves=c;let d=b.curves,e=d.length;for(let a=0;a<e;++a){let b=d[a],e=Do[b.type];c.push(new e().fromJSON(b))}a.cacheLengths=null},to=class Path extends so{constructor(a){super();this.currentPoint=null;this.type="Path";this.currentPoint=new S;if(a)this.setFromPoints(a)}setFromPoints(a){let b=this,c=a[0];b.moveTo(c.x,c.y);let d=a.length;for(let c=1;c<d;++c){let d=a[c];b.lineTo(d.x,d.y)}return this}moveTo(a,b){this.currentPoint.set(a,b);return this}lineTo(a,b){let c=this.currentPoint;this.curves.push(new en(new S(c.x,c.y),new S(a,b)));c.set(a,b);return this}quadraticCurveTo(a,b,c,d){let e=this.currentPoint;this.curves.push(new gn(new S(e.x,e.y),new S(a,b),new S(c,d)));e.set(c,d);return this}bezierCurveTo(a,b,c,d,e,f){let g=this.currentPoint;this.curves.push(new jn(new S(g.x,g.y),new S(a,b),new S(c,d),new S(e,f)));g.set(e,f);return this}splineThru(a){let c=this.currentPoint,b=[new S(c.x,c.y)].concat(a);this.curves.push(new ln(b));c.copy(a[a.length-1]);return this}arc(a,b,c,d,e,f){let g=this.currentPoint;this.absarc(a+g.x,b+g.y,c,d,e,f);return this}absarc(a,b,c,d,e,f){this.absellipse(a,b,c,c,d,e,f);return this}ellipse(a,b,c,d,e,f,g,h){let i=this.currentPoint;this.absellipse(a+i.x,b+i.y,c,d,e,f,g,h);return this}absellipse(a,b,c,d,e,f,g,h){let j=new cn(a,b,c,d,e,f,g,h),k=this.currentPoint,l=this.curves;if(l.length>0){let a=j.getPoint(0);if(!a.equals(k))this.lineTo(a.x,a.y)}l.push(j);k.copy(j.getPoint(1));return this}copy(a){zo(this,a);return this}toJSON(){return Ao(this)}fromJSON(a){return Eo(this,a)}},Eo=(a,b)=>{Bo(a,b);return a},zo=(a,b)=>{let d;wo(a,b);let c=a.currentPoint;(d=b.currentPoint,c).copy(d)},Ao=a=>{let b=xo(a);b.currentPoint=a.currentPoint.toArray();return b},Bo=(a,b)=>{let d;yo(a,b);let c=a.currentPoint;(d=b.currentPoint,c).fromArray(d)},uo=a=class Shape extends to{constructor(a){super(a);this.uuid=null;this.holes=null;this.uuid=o();this.type="Shape";this.holes=[]}getPointsHoles(a){let b=[],c=this.holes,d=c.length;for(let e=0;e<d;++e)b[e]=c[e].getPoints(a);return b}extractPoints(a){let b=this;return{shape:b.getPoints(a),holes:b.getPointsHoles(a)}}copy(a){zo(this,a);let b=[];this.holes=b;let c=a.holes,d=c.length;for(let a=0;a<d;++a)b.push(c[a].clone());return this}toJSON(){let a=Ao(this);a.uuid=this.uuid;let b=[];a.holes=b;let c=this.holes,d=c.length;for(let a=0;a<d;++a)b.push(c[a].toJSON());return a}fromJSON(a){return Fo(this,a)}},Fo=(b,c)=>{Bo(b,c);b.uuid=c.uuid;let d=[];b.holes=d;let e=c.holes,f=e.length;for(let b=0;b<f;++b){let c;d.push((c=new to(void 0),(a!==void 0&&c instanceof a?Fo:Eo)(c,e[b])))}return b},vo=class ShapePath{constructor(){this.type="ShapePath";this.color=new bg(void 0,void 0,void 0);this.subPaths=[];this.currentPath=null;this.userData={}}moveTo(a,b){let c=new to(void 0);this.currentPath=c;this.subPaths.push(c);c.moveTo(a,b);return this}lineTo(a,b){this.currentPath.lineTo(a,b);return this}quadraticCurveTo(a,b,c,d){this.currentPath.quadraticCurveTo(a,b,c,d);return this}bezierCurveTo(a,b,c,d,e,f){this.currentPath.bezierCurveTo(a,b,c,d,e,f);return this}splineThru(a){this.currentPath.splineThru(a);return this}toShapes(){let q=this.userData.style,a=(q?q.fillRule:q)||"nonzero";if(a!=="nonzero"&&a!=="evenodd"){warn("Fill-rule \""+a+"\" is not supported, falling back to \"nonzero\".");a="nonzero"}let b=a==="evenodd",r=this.subPaths,c=r.length,d=[],e=[],f=new Float64Array(c*4|0),g=new Float64Array(c*2|0),h=[],i=new Int32Array(c),j=0,k=[];for(let a=0;a<c;a=a+1|0){let s=r[a],b=s.getPoints(),t=b.length;if(t<3)continue;let c=oo(b);if(c==0)continue;let l=1/0,m=1/0,n=-1/0,o=-1/0;for(let a=0;a<t;++a){let e=b[a],c=e.x,d=e.y;l=Math.min(l,c);m=Math.min(m,d);n=Math.max(n,c);o=Math.max(o,d)}let u=j*4|0;f[u]=l;f[u+1|0]=m;f[u+2|0]=n;f[u+3|0]=o;let p=0,q=0;if(!(n<l||o<m)){p=(l+n)*.5;q=(m+o)*.5}if(!Co(p,q,b)){let a=[];for(let c=0;c<t;++c){let f=b[c],g=b[(c+1)%t],d=f.y,e=g.y;if(d>q!=e>q){let b=f.x,c=g.x;a.push(b+(q-d)*(c-b)/(e-d))}}if(a.length>1){a.sort((a,b)=>a-b);p=(a[0]+a[1])/2}}g[j*2|0]=p;g[(j*2|0)+1|0]=q;d.push(s);e.push(b);h.push(Math.abs(c));i[j]=c<0?-1:1;k.push(j);j=j+1|0}k.sort((a,b)=>h[b]-h[a]);let l=new Int32Array(c),m=new Uint8Array(c),n=new Uint8Array(c);for(let a=0;a<j;a=a+1|0){let c=k[a],d=0;l[c]=-1;for(let b=a-1|0;b>=0;b=b-1|0){let a=k[b],h=c*4|0,j=a*4|0;if(!(f[j]<=f[h]&&f[h+2|0]<=f[j+2|0]&&f[j+1|0]<=f[h+1|0]&&f[h+3|0]<=f[j+3|0]))continue;if(!Co(g[c*2|0],g[(c*2|0)+1|0],e[a]))continue;l[c]=m[a]!=0?l[a]:a;d=i[a];i[c]=i[c]+d|0;break}let h=i[c];if((b?(h&1)!=0:h!=0)==(b?(d&1)!=0:d!=0))m[c]=1}for(let a=0;a<j;a=a+1|0){let b=k[a];if(m[b]!=0)continue;let c=l[b];n[b]=c==-1||n[c]==2?1:2}let o=[],p=[];for(let a=0;a<j;a=a+1|0){let b=k[a];if(m[b]!=0||n[b]!=1)continue;let c=new uo(void 0);c.curves=d[b].curves;o.push(c);p[b]=c}for(let a=0;a<j;a=a+1|0){let b=k[a];if(m[b]!=0||n[b]!=2)continue;let e=l[b];if(e==-1)continue;let f=p[e];if(!f)continue;let c=new to(void 0);c.curves=d[b].curves;f.holes.push(c)}return o}},Co=(a,b,c)=>{let d=!1,f=c.length,e=f-1;for(let g=0;g<f;++g){let j=c[g],k=c[e],f=j.x,h=j.y,i=k.y;if(h>b!=i>b)if(a<(k.x-f)*(b-h)/(i-h)+f)d=!d;e=g}return d},Jo=(a,b,c,d,e)=>{Ko(a,b);a.setAttribute("position",Lo(c,3));a.setAttribute("normal",Lo(d,3));a.setAttribute("uv",Lo(e,2))},Ko=(a,b)=>{if(a.setIndex===Uo){let c=!1;for(let a=(b.length|0)-1|0;a>=0;--a)if(b[a]>=65535){c=!0;break}if(c)a.setIndex(new Rg(b,1,void 0));else a.setIndex(new Pg(b,1,void 0))}else a.setIndex(Vo.from(b))},Lo=(a,b)=>{let c=new Tg(void 0,b,void 0);c.array=a;c.count=+(a.length|0)/b;return c},Mo=a=>a>=0?Math.floor(a)+1:0,No=a=>a>0?Math.ceil(a):0,Oo=(a,b,c,d,e)=>{a[b]=c;a[b+1|0]=d;a[b+2|0]=e},Po=(a,b,c,d)=>{a[b]=c;a[b+1|0]=d},Qo=(a,b,c,d,e)=>{a[b]=c;a[b+1|0]=d;a[b+2|0]=e;return b+3|0},Ro=(a,b,c,d,e,f)=>{a[b]=c;a[b+1|0]=d;a[b+2|0]=f;a[b+3|0]=d;a[b+4|0]=e;a[b+5|0]=f;return b+6|0},So=(a,b,c,d,e)=>{let f=d+1;for(let g=0;g<e;++g){for(let e=0;e<d;++e){let d=c+e+f*g,h=c+e+f*(g+1);b=Ro(a,b,d,h,h+1,d+1)}}return b},Go=class PlaneGeometry extends mj{constructor(a=1,b=1,c=1,d=1){super();this.type="PlaneGeometry";this.parameters={width:a,height:b,widthSegments:c,heightSegments:d};let e=+a,f=+b,o=e/2,p=f/2,g=Math.floor(+c),h=Math.floor(+d),q=e/g,r=f/h,s=Mo(g)*Mo(h),t=6*No(g)*No(h),i=new Float32Array(s*3|0),j=new Float32Array(s*3|0),k=new Float32Array(s*2|0),l=new Float64Array(t|0),m=0,n=0;for(let a=0;a<h+1;++a){let b=a*r-p,c=1-a/h;for(let a=0;a<g+1;++a){i[m]=a*q-o;i[m+1|0]=-b;j[m+2|0]=1;Po(k,n,a/g,c);m=m+3|0;n=n+2|0}}So(l,0,0,g,h);Jo(this,l,i,j,k)}copy(a){super.copy(a);this.parameters=Object.assign({},a.parameters);return this}},To=(a,b,c,d,e,f,g,h,i,j,k,l,m,n,o,p,q,r)=>{let v=k/n,w=l/o,x=k/2,y=l/2,z=m/2,A=m>0?1:-1,s=q*3|0,t=q*2|0;for(let a=0;a<o+1;++a){let e=a*w-y,k=1-a/o;for(let a=0;a<n+1;++a){b[s+f|0]=(a*v-x)*i;b[s+g|0]=e*j;b[s+h|0]=z;c[s+h|0]=A;Po(d,t,a/n,k);s=s+3|0;t=t+2|0}}let u=So(e,r,q,n,o);a.addGroup(+r,u-r|0,p);return u},Ho=class BoxGeometry extends mj{constructor(a=1,b=1,c=1,d=1,e=1,f=1){super();this.type="BoxGeometry";this.parameters={width:a,height:b,depth:c,widthSegments:d,heightSegments:e,depthSegments:f};let g=+a,h=+b,i=+c,j=Math.floor(+d),k=Math.floor(+e),l=Math.floor(+f),s=Mo(l)*Mo(k),t=Mo(j)*Mo(l),u=Mo(j)*Mo(k),v=2*(s+t+u),m=new Float32Array(v*3|0),n=new Float32Array(v*3|0),o=new Float32Array(v*2|0),p=new Float64Array(12*(No(l)*No(k)+No(j)*No(l)+No(j)*No(k))|0),q=this,r=To(q,m,n,o,p,2,1,0,-1,-1,i,h,g,l,k,0,0,0);r=To(q,m,n,o,p,2,1,0,1,-1,i,h,-g,l,k,1,s,r);r=To(q,m,n,o,p,0,2,1,1,1,g,i,h,j,l,2,2*s,r);r=To(q,m,n,o,p,0,2,1,1,-1,g,i,-h,j,l,3,2*s+t,r);r=To(q,m,n,o,p,0,1,2,1,-1,g,h,i,j,k,4,2*(s+t),r);To(q,m,n,o,p,0,1,2,-1,-1,g,h,-i,j,k,5,2*(s+t)+u,r);Jo(q,p,m,n,o)}copy(a){super.copy(a);this.parameters=Object.assign({},a.parameters);return this}},Io=class SphereGeometry extends mj{constructor(a=1,b=32,c=16,d=0,e=6.283185307179586,f=0,g=3.141592653589793){super();this.type="SphereGeometry";this.parameters={radius:a,widthSegments:b,heightSegments:c,phiStart:d,phiLength:e,thetaStart:f,thetaLength:g};let h=+a,i=Math.max(3,Math.floor(+b)),j=Math.max(2,Math.floor(+c)),k=+d,l=+e,m=+f,n=+g,o=Math.min(m+n,3.141592653589793),y=m>0,z=o<3.141592653589793,p=(j+1)*(i+1),q=2*j-(y?0:1)-(z?0:1);if(!(p>0)){p=0;q=0}let r=new Float32Array(p*3|0),s=new Float32Array(p*3|0),t=new Float32Array(p*2|0),u=new Float64Array(3*i*q|0),v=0,w=0;for(let a=0;a<=j;++a){let d=a/j,e=h*Math.cos(m+d*n),b=Math.sqrt(h*h-e*e),c=0;if(a==0&&m==0)c=.5/i;else if(a==j&&o==3.141592653589793)c=-.5/i;for(let a=0;a<=i;++a){let g=a/i,h=k+g*l,j=-b*Math.cos(h),m=b*Math.sin(h);Oo(r,v,j,e,m);let f=Math.sqrt(j*j+e*e+m*m),n=1/(f>0?f:1);Oo(s,v,j*n,e*n,m*n);Po(t,w,g+c,1-d);v=v+3|0;w=w+2|0}}let x=0;for(let a=0;a<j;++a){for(let b=0;b<i;++b){let c=a*(i+1)+b,d=c+i+1;if(a!=0||y)x=Qo(u,x,c+1,c,d+1);if(a!=j-1||z)x=Qo(u,x,c,d,d+1)}}Jo(this,u,r,s,t)}copy(a){super.copy(a);this.parameters=Object.assign({},a.parameters);return this}},Wo=class CircleGeometry extends mj{constructor(a=1,b=32,c=0,d=6.283185307179586){super();this.type="CircleGeometry";this.parameters={radius:a,segments:b,thetaStart:c,thetaLength:d};let e=+a,f=Math.max(3,+b),g=+c,h=+d,i=Mo(f),q=i+1,j=new Float32Array(q*3|0),k=new Float32Array(q*3|0),l=new Float32Array(q*2|0),m=new Float64Array(3*Math.max(0,i-1)|0);k[2]=1;l[0]=.5;l[1]=.5;let n=3,o=2;for(let a=0;a<=f;++a){let b=g+a/f*h,c=e*Math.cos(b),d=e*Math.sin(b);j[n]=c;j[n+1|0]=d;k[n+2|0]=1;Po(l,o,(c/e+1)/2,(d/e+1)/2);n=n+3|0;o=o+2|0}let p=0;for(let a=1;a<=f;++a){m[p]=a;m[p+1|0]=a+1;p=p+3|0}Jo(this,m,j,k,l)}copy(a){super.copy(a);this.parameters=Object.assign({},a.parameters);return this}},Xo=class RingGeometry extends mj{constructor(a=.5,b=1,c=32,d=1,e=0,f=6.283185307179586){super();this.type="RingGeometry";this.parameters={innerRadius:a,outerRadius:b,thetaSegments:c,phiSegments:d,thetaStart:e,thetaLength:f};let g=+a,h=+b,i=Math.max(3,+c),j=Math.max(1,+d),k=+e,l=+f,u=Mo(j)*Mo(i),m=new Float32Array(u*3|0),n=new Float32Array(u*3|0),o=new Float32Array(u*2|0),p=new Float64Array(6*No(j)*No(i)|0),q=g,v=(h-g)/j,r=0,s=0;for(let a=0;a<=j;++a){for(let a=0;a<=i;++a){let b=k+a/i*l,c=q*Math.cos(b),d=q*Math.sin(b);m[r]=c;m[r+1|0]=d;n[r+2|0]=1;Po(o,s,(c/h+1)/2,(d/h+1)/2);r=r+3|0;s=s+2|0}q=q+v}let t=0;for(let a=0;a<j;++a){let b=a*(i+1);for(let a=0;a<i;++a){let f,g,c=a+b,d=c+i+1,e=c+1;t=Ro((f=t,g=c+i+2,p),f,c,d,g,e)}}Jo(this,p,m,n,o)}copy(a){super.copy(a);this.parameters=Object.assign({},a.parameters);return this}},ap=(a,b,c,d,e,f,g,h,i,j,k,l,m)=>{let p=f?1:-1,q=h*p,n=l*3|0,o=l*2|0;for(let a=1;a<=i;++a){b[n+1|0]=q;c[n+1|0]=p;Po(d,o,.5,.5);n=n+3|0;o=o+2|0}let r=l+No(i);for(let a=0;a<=i;++a){let h=a/i*k+j,e=Math.cos(h),f=Math.sin(h);Oo(b,n,g*f,q,g*e);c[n+1|0]=p;Po(d,o,e*.5+.5,f*.5*p+.5);n=n+3|0;o=o+2|0}let s=m;for(let a=0;a<i;++a){let b=r+a;m=Qo(e,m,f?b:b+1,f?b+1:b,l+a)}a.addGroup(+s,m-s|0,f?1:2);return m},Yo=class CylinderGeometry extends mj{constructor(a=1,b=1,c=1,d=32,e=1,f=!1,g=0,h=6.283185307179586){super();this.type="CylinderGeometry";this.parameters={radiusTop:a,radiusBottom:b,height:c,radialSegments:d,heightSegments:e,openEnded:f,thetaStart:g,thetaLength:h};let i=+a,j=+b,k=+c,l=Math.floor(+d),m=Math.floor(+e),n=+g,o=+h,A=k/2,B=f===!1&&i>0,C=f===!1&&j>0,p=Mo(l),D=Mo(m)*p,E=No(l)+p,F=D+(B?E:0)+(C?E:0),q=0;if(m>0)q=2*m-(i>0?0:1)-(j>0?0:1);let G=3*No(l),r=new Float32Array(F*3|0),s=new Float32Array(F*3|0),t=new Float32Array(F*2|0),u=new Float64Array(3*No(l)*q+(B?G:0)+(C?G:0)|0),H=(j-i)/k,v=0,w=0;for(let a=0;a<=m;++a){let b=a/m,c=b*(j-i)+i,d=-b*k+A;for(let a=0;a<=l;++a){let h=a/l,i=h*o+n,e=Math.sin(i),f=Math.cos(i);Oo(r,v,c*e,d,c*f);let g=Math.sqrt(e*e+H*H+f*f),j=1/(g>0?g:1);Oo(s,v,e*j,H*j,f*j);Po(t,w,h,1-b);v=v+3|0;w=w+2|0}}let x=0;for(let a=0;a<l;++a){for(let b=0;b<m;++b){let c=b*p+a,d=(b+1)*p+a;if(i>0||b!=0)x=Qo(u,x,c,d,c+1);if(j>0||b!=m-1)x=Qo(u,x,d,d+1,c+1)}}let y=this;y.addGroup(0,+x,0);let z=D;if(B){x=ap(y,r,s,t,u,!0,i,A,l,n,o,z,x);z=z+E}if(C)ap(y,r,s,t,u,!1,j,A,l,n,o,z,x);Jo(y,u,r,s,t)}copy(a){super.copy(a);this.parameters=Object.assign({},a.parameters);return this}},Zo=class ConeGeometry extends Yo{constructor(a=1,b=1,c=32,d=1,e=!1,f=0,g=6.283185307179586){super(0,a,b,c,d,e,f,g);this.type="ConeGeometry";this.parameters={radius:a,height:b,radialSegments:c,heightSegments:d,openEnded:e,thetaStart:f,thetaLength:g}}},$o=class TorusGeometry extends mj{constructor(a=1,b=.4,c=12,d=48,e=6.283185307179586,f=0,g=6.283185307179586){super();this.type="TorusGeometry";this.parameters={radius:a,tube:b,radialSegments:c,tubularSegments:d,arc:e,thetaStart:f,thetaLength:g};let h=+a,i=+b,j=Math.floor(+c),k=Math.floor(+d),l=+e,m=+f,n=+g,v=Mo(j)*Mo(k),o=new Float32Array(v*3|0),p=new Float32Array(v*3|0),q=new Float32Array(v*2|0),r=new Float64Array(6*No(j)*No(k)|0),s=0,t=0;for(let a=0;a<=j;++a){let b=m+a/j*n,c=h+i*Math.cos(b),d=i*Math.sin(b);for(let b=0;b<=k;++b){let i=b/k*l,e=Math.cos(i),f=Math.sin(i),m=c*e,n=c*f;Oo(o,s,m,n,d);let r=m-h*e,u=n-h*f,g=Math.sqrt(r*r+u*u+d*d),v=1/(g>0?g:1);Oo(p,s,r*v,u*v,d*v);Po(q,t,b/k,a/j);s=s+3|0;t=t+2|0}}let w=k+1,u=0;for(let a=1;a<=j;++a){for(let b=1;b<=k;++b){let f,g,c=w*a+b-1,d=w*(a-1)+b-1,e=w*a+b;u=Ro((f=u,g=w*(a-1)+b,r),f,c,d,g,e)}}Jo(this,r,o,p,q)}copy(a){super.copy(a);this.parameters=Object.assign({},a.parameters);return this}},bp=(a,b,c,d,e)=>{let f=Math.cos(a),g=Math.sin(a),i=c/b*a,h=Math.cos(i);cp[e]=d*(2+h)*.5*f;cp[e+1]=d*(2+h)*g*.5;cp[e+2]=d*Math.sin(i)*.5},_o=class TorusKnotGeometry extends mj{constructor(a=1,b=.4,c=64,d=8,e=2,f=3){super();this.type="TorusKnotGeometry";this.parameters={radius:a,tube:b,tubularSegments:c,radialSegments:d,p:e,q:f};let g=+a,h=+b,i=Math.floor(+c),j=Math.floor(+d),k=+e,l=+f,t=Mo(i)*Mo(j),m=new Float32Array(t*3|0),n=new Float32Array(t*3|0),o=new Float32Array(t*2|0),p=new Float64Array(6*No(i)*No(j)|0),q=0,r=0;for(let a=0;a<=i;++a){let u=a/i*k*3.141592653589793*2;bp(u,k,l,g,0);bp(u+.01,k,l,g,3);let v=cp[0],w=cp[1],x=cp[2],y=cp[3]-v,z=cp[4]-w,A=cp[5]-x,b=cp[3]+v,c=cp[4]+w,d=cp[5]+x,e=z*d-A*c,f=A*b-y*d,p=y*c-z*b;b=f*A-p*z;c=p*y-e*A;d=e*z-f*y;let s=Math.sqrt(e*e+f*f+p*p),B=1/(s>0?s:1);e=e*B;f=f*B;p=p*B;let t=Math.sqrt(b*b+c*c+d*d),C=1/(t>0?t:1);b=b*C;c=c*C;d=d*C;for(let g=0;g<=j;++g){let l=g/j*3.141592653589793*2,s=-h*Math.cos(l),t=h*Math.sin(l),u=v+(s*b+t*e),y=w+(s*c+t*f),z=x+(s*d+t*p);Oo(m,q,u,y,z);let A=u-v,B=y-w,C=z-x,k=Math.sqrt(A*A+B*B+C*C),D=1/(k>0?k:1);Oo(n,q,A*D,B*D,C*D);Po(o,r,a/i,g/j);q=q+3|0;r=r+2|0}}let u=j+1,s=0;for(let a=1;a<=i;++a){for(let b=1;b<=j;++b){let f,g,c=u*(a-1)+(b-1),d=u*a+(b-1),e=u*(a-1)+b;s=Ro((f=s,g=u*a+b,p),f,c,d,g,e)}}Jo(this,p,m,n,o)}copy(a){super.copy(a);this.parameters=Object.assign({},a.parameters);return this}},dp=class LatheGeometry extends mj{constructor(a=void 0,b=12,c=0,d=6.283185307179586){super();if(a===void 0)a=[new S(0,-.5),new S(.5,0),new S(0,.5)];this.type="LatheGeometry";this.parameters={points:a,segments:b,phiStart:c,phiLength:d};let e=Math.floor(+b),f=+c,g=Math.max(0,Math.min(6.283185307179586,+d)),h=a.length,x=h-1,i=Math.max(0,h)|0,j=new Float64Array(i),k=new Float64Array(i),l=0,m=0,n=0,o=0;for(let b=0;b<=x;++b){let c=l,d=m,e=n;if(b==0||b!=x){let f=a[o+1|0],g=a[o],h=+f.x-+g.x,i=+f.y-+g.y,j=i*0,k=b==0;c=k?i:i+l;d=k?-h:-h+m;e=k?j:j+n;l=i;m=-h;n=j}let f=Math.sqrt(c*c+d*d+e*e),g=1/(f>0?f:1);j[o]=c*g;k[o]=d*g;o=o+1|0}let y=Mo(e)*Math.max(0,h),p=new Float32Array(y*3|0),q=new Float32Array(y*3|0),r=new Float32Array(y*2|0),s=new Float64Array(6*No(e)*No(x)|0),z=1/e,t=0,u=0;for(let b=0;b<=e;++b){let h=f+b*z*g,c=Math.sin(h),d=Math.cos(h);o=0;for(let f=0;f<=x;++f){let h=a[o],g=+h.x;p[t]=g*c;p[t+1|0]=+h.y;p[t+2|0]=g*d;r[u]=b/e;r[u+1|0]=f/x;q[t]=j[o]*c;q[t+1|0]=k[o];q[t+2|0]=j[o]*d;t=t+3|0;u=u+2|0;o=o+1|0}}let v=0;for(let a=0;a<e;++a){for(let b=0;b<x;++b){let c=b+a*h,d=c+h;s[v]=c;s[v+1|0]=d;s[v+2|0]=c+1;s[v+3|0]=d+1;s[v+4|0]=c+1;s[v+5|0]=d;v=v+6|0}}let w=this;Ko(w,s);w.setAttribute("position",Lo(p,3));w.setAttribute("uv",Lo(r,2));w.setAttribute("normal",Lo(q,3))}copy(a){super.copy(a);this.parameters=Object.assign({},a.parameters);return this}},ep=class CapsuleGeometry extends mj{constructor(a=1,b=1,c=4,d=8,e=1){super();this.type="CapsuleGeometry";this.parameters={radius:a,height:b,capSegments:c,radialSegments:d,heightSegments:e};let f=+a,g=Math.max(0,+b),h=Math.max(1,Math.floor(+c)),i=Math.max(3,Math.floor(+d)),j=Math.max(1,Math.floor(+e)),r=g/2,s=1.5707963267948966*f,t=2*s+g,u=h*2+j,v=i+1,w=Mo(u)*Mo(i),k=new Float32Array(w*3|0),l=new Float32Array(w*3|0),m=new Float32Array(w*2|0),n=new Float64Array(6*No(u)*No(i)|0),o=0,p=0,q=0;for(let a=0;a<=u;++a){let b=0,c=0,d=0,e=0;if(a<=h){let g=a/h,i=g*3.141592653589793/2;c=-r-f*Math.cos(i);d=f*Math.sin(i);e=-f*Math.cos(i);b=g*s}else if(a<=h+j){let e=(a-h)/j;c=-r+e*g;d=f;b=s+e*g}else{let i=(a-h-j)/h,k=i*3.141592653589793/2;c=r+f*Math.sin(k);d=f*Math.cos(k);e=f*Math.sin(k);b=s+g+i*s}let w=Math.max(0,Math.min(1,b/t)),x=a==0?.5/i:a==u?-.5/i:0;for(let a=0;a<=i;++a){let h=a/i,j=h*3.141592653589793*2,b=Math.sin(j),f=Math.cos(j),n=-d*f,q=d*b;k[o]=n;k[o+1|0]=c;k[o+2|0]=q;let g=Math.sqrt(n*n+e*e+q*q),r=1/(g>0?g:1);l[o]=n*r;l[o+1|0]=e*r;l[o+2|0]=q*r;m[p]=h+x;m[p+1|0]=w;o=o+3|0;p=p+2|0}if(a>0){let b=(a-1)*v,c=a*v;for(let a=0;a<i;++a){let d=b+a+1,e=c+a;n[q]=b+a;n[q+1|0]=d;n[q+2|0]=e;n[q+3|0]=d;n[q+4|0]=c+a+1;n[q+5|0]=e;q=q+6|0}}}Jo(this,n,k,l,m)}copy(a){super.copy(a);this.parameters=Object.assign({},a.parameters);return this}},kp=(a,b,c,d,e,f)=>{if(c>e)throw new TypeError("Cannot read properties of undefined (reading '"+(d|0)+"')");let g=e-c;if(d>g)throw new TypeError("Cannot read properties of undefined (reading 'x')");let h=c/e,i=d/g,j=d==0&&c==e&&!f;for(let c=0;c<3;++c){let d=np[c],e=np[c+6],f=d+(e-d)*h,g=np[c+3];a[b+c|0]=j?f:f+(g+(e-g)*h-f)*i}return b+3|0},mp=(a,b)=>Math.atan2(b,-a),fp=class PolyhedronGeometry extends mj{constructor(a=[],b=[],c=1,d=0){super();this.type="PolyhedronGeometry";this.parameters={vertices:a,indices:b,radius:c,detail:d};let e=typeof d=="string",r=e?+(d+"1"):+d+1,f=0;for(let a=0;a<r;++a){let b=2*(r-a)-1;if(b>0)f=f+Math.ceil(b)}let g=b.length;g=g>0?Math.ceil(g/3):0;let h=g*f*9|0,i=new Float64Array(h),j=0;for(let c=0;+c<g;c=c+1|0){for(let d=0;d<3;++d){let e=+b[(c*3|0)+d|0]*3;for(let b=0;b<3;++b){let c=a[e+ +b];np[d*3+b]=d<2?c===void 0?0:+c:+c}}if(f==0)continue;for(let a=0;a<r;++a){let b=2*(r-a)-1;for(let c=0;c<b;++c){let b=Math.floor(c/2),d=c%2==0;j=kp(i,j,a,b+1,r,e);j=kp(i,j,a+1,d?b:b+1,r,e);j=kp(i,j,d?a:a+1,b,r,e)}}}let k=+c,s=h/3|0,l=new Float64Array(s*2|0),m=new Float32Array(h),n=new Float32Array(h),o=0;for(let a=0;a<h;a=a+3|0){let b=i[a],c=i[a+1],d=i[a+2|0],e=Math.sqrt(b*b+c*c+d*d),f=1/(e>0?e:1);b=b*f*k;c=c*f*k;d=d*f*k;i[a]=b;i[a+1]=c;i[a+2|0]=d;m[a]=b;m[a+1]=c;m[a+2|0]=d;n[a]=b;n[a+1]=c;n[a+2|0]=d;l[o]=mp(b,d)/2/3.141592653589793+.5;l[o+1|0]=1-(Math.atan2(-c,Math.sqrt(b*b+d*d))/3.141592653589793+.5);o=o+2|0}let t=1/3;o=0;for(let a=0;a<h;a=a+9|0){let b=mp((i[a]+i[a+3|0]+i[a+6|0])*t,(i[a+2|0]+i[a+5|0]+i[a+8|0])*t);for(let c=0;c<9;c=c+3){if(b<0&&l[o]==1)l[o]=l[o]-1;if(i[a+c|0]==0&&i[(a+c|0)+2|0]==0)l[o]=b/2/3.141592653589793+.5;o=o+2|0}}for(let a=0;a<(s*2|0);a=a+6|0){let b=l[a],c=l[a+2|0],d=l[a+4|0];if(Math.max(Math.max(b,c),d)>.9&&Math.min(Math.min(b,c),d)<.1){if(b<.2){let b=a;l[b]=l[b]+1}if(c<.2){let b=a+2|0;l[b]=l[b]+1}if(d<.2){let b=a+4|0;l[b]=l[b]+1}}}let p=new Float32Array(s*2|0);for(let a=0;a<(s*2|0);++a)p[a]=l[a];let q=this;q.setAttribute("position",Lo(m,3));q.setAttribute("normal",Lo(n,3));q.setAttribute("uv",Lo(p,2));if(d===0)q.computeVertexNormals();else q.normalizeNormals()}copy(a){super.copy(a);this.parameters=Object.assign({},a.parameters);return this}},gp=class TetrahedronGeometry extends fp{constructor(a=1,b=0){super([1,1,1,-1,-1,1,-1,1,-1,1,-1,-1],[2,1,0,0,3,2,1,3,0,2,3,1],a,b);this.type="TetrahedronGeometry";this.parameters={radius:a,detail:b}}},hp=class OctahedronGeometry extends fp{constructor(a=1,b=0){super([1,0,0,-1,0,0,0,1,0,0,-1,0,0,0,1,0,0,-1],[0,2,4,0,4,3,0,3,5,0,5,2,1,2,5,1,5,3,1,3,4,1,4,2],a,b);this.type="OctahedronGeometry";this.parameters={radius:a,detail:b}}},ip=class IcosahedronGeometry extends fp{constructor(a=1,b=0){let c=(1+Math.sqrt(5))/2;super([-1,c,0,1,c,0,-1,-c,0,1,-c,0,0,-1,c,0,1,c,0,-1,-c,0,1,-c,c,0,-1,c,0,1,-c,0,-1,-c,0,1],[0,11,5,0,5,1,0,1,7,0,7,10,0,10,11,1,5,9,5,11,4,11,10,2,10,7,6,7,1,8,3,9,4,3,4,2,3,2,6,3,6,8,3,8,9,4,9,5,2,4,11,6,2,10,8,6,7,9,8,1],a,b);this.type="IcosahedronGeometry";this.parameters={radius:a,detail:b}}},jp=class DodecahedronGeometry extends fp{constructor(a=1,b=0){let c=(1+Math.sqrt(5))/2,d=1/c;super([-1,-1,-1,-1,-1,1,-1,1,-1,-1,1,1,1,-1,-1,1,-1,1,1,1,-1,1,1,1,0,-d,-c,0,-d,c,0,d,-c,0,d,c,-d,-c,0,-d,c,0,d,-c,0,d,c,0,-c,0,-d,c,0,-d,-c,0,d,c,0,d],[3,11,7,3,7,15,3,15,13,7,19,17,7,17,6,7,6,15,17,4,8,17,8,10,17,10,6,8,0,16,8,16,2,8,2,10,0,12,1,0,1,18,0,18,16,6,10,2,6,2,13,6,13,15,2,16,18,2,18,3,2,3,13,18,1,9,18,9,11,18,11,3,4,14,12,4,12,0,4,0,8,11,9,5,11,5,19,11,19,7,19,5,14,19,14,4,19,4,17,1,12,14,1,14,5,1,5,9],a,b);this.type="DodecahedronGeometry";this.parameters={radius:a,detail:b}}},rp=(a,b,c,d,e,f)=>{let n=b>=0&&b<+(c.length|0)&&Math.floor(b)==b,o=n?b|0:0;if(n&&c[o]>=0){wp[0]=d[3*o|0];wp[1]=d[(3*o|0)+1|0];wp[2]=d[(3*o|0)+2|0];return c[o]}let g=a.getX(b),h=a.getY(b),i=a.getZ(b),j=+g,k=+h,l=+i,m=f?""+Math.round(j*1e4)+","+Math.round(k*1e4)+","+Math.round(l*1e4):String(g)+","+String(h)+","+String(i),p=e.get(m)??e.size;if(p==e.size)e.set(m,p);if(n){c[o]=p;d[3*o|0]=j;d[(3*o|0)+1|0]=k;d[(3*o|0)+2|0]=l}wp[0]=j;wp[1]=k;wp[2]=l;return p},sp=a=>{let b=+a.count,c=new Int32Array(b>0?Math.floor(b)|0:0);c.fill(-1);return c},tp=(a,b)=>{if(b<=(a.length|0))return a;let c=new Float32Array(b*2|0);c.set(a);return c},up=(a,b)=>+a*67108864+ +b,op=class EdgesGeometry extends mj{constructor(a=null,b=1){super();this.type="EdgesGeometry";this.parameters={geometry:a,thresholdAngle:b};if(a!==null){let c=Math.cos(.017453292519943295*+b),d=a.getIndex(),e=a.getAttribute("position"),f=!!d,g=+(f?d.count:e.count),h=sp(e),i=new Float64Array((h.length|0)*3|0),j=new Map,k=new Map,l=[],m=[],n=[],o=new Float64Array(9),p=new Float64Array(3),q=new Int32Array(3),r=new Float32Array(96),s=0;for(let a=0;a<g;a=a+3){for(let b=0;b<3;++b){let c=f?+d.getX(a+ +b):a+ +b;p[b]=c;q[b]=rp(e,c,h,i,j,!0);o[3*b]=wp[0];o[3*b+1]=wp[1];o[3*b+2]=wp[2]}let u=o[6]-o[3],v=o[7]-o[4],w=o[8]-o[5],x=o[0]-o[3],y=o[1]-o[4],z=o[2]-o[5],b=v*z-w*y,g=w*x-u*z,t=u*y-v*x,A=b*b+g*g+t*t;if(A>0){let a=1/Math.sqrt(A);b=b*a;g=g*a;t=t*a}else{b=0;g=0;t=0}if(q[0]==q[1]||q[1]==q[2]||q[2]==q[0])continue;for(let a=0;a<3;++a){let d=(a+1)%3,e=k.get(up(q[d],q[a]))??-1;if(e>=0){let f=3*e|0;if(b*m[f]+g*m[f+1|0]+t*m[f+2|0]<=c){r=tp(r,s+6|0);Oo(r,s,o[3*a],o[3*a+1],o[3*a+2]);r[s+3|0]=o[3*d];r[s+4|0]=o[3*d+1];r[s+5|0]=o[3*d+2];s=s+6|0}k.set(up(q[d],q[a]),-1);n[e]=!1}else{let c=up(q[a],q[d]);if(!k.has(c)){k.set(c,n.length);n.push(!0);l.push(p[a]);l.push(p[d]);m.push(b);m.push(g);m.push(t)}}}}for(let a=0;a<n.length;++a)if(n[a]){r=tp(r,s+6|0);rp(e,l[2*a],h,i,j,!0);Oo(r,s,wp[0],wp[1],wp[2]);rp(e,l[2*a+1],h,i,j,!0);r[s+3|0]=wp[0];r[s+4|0]=wp[1];r[s+5|0]=wp[2];s=s+6|0}this.setAttribute("position",Lo(r.slice(0,s),3))}}copy(a){super.copy(a);this.parameters=Object.assign({},a.parameters);return this}},pp=class WireframeGeometry extends mj{constructor(a=null){super();this.type="WireframeGeometry";this.parameters={geometry:a};if(a!==null){let j=a.attributes.position,b=sp(j),c=new Float64Array((b.length|0)*3|0),d=new Map,e=new Set,f=new Float32Array(96),g=0,k=a.index,h=k!==null,l=h?a.groups:[],m=h?Math.max(1,l.length):1,n=h&&l.length==0,i=new Float64Array(3);for(let a=0;a<m;++a){let m=0,o=0;if(!h)o=No(+j.count/3)*3;else if(n)o=+k.count;else{let b=l[a],c=b.start;m=+c;o=+(c+b.count)}for(let a=m;a<o;a=a+3){for(let b=0;b<3;++b)i[b]=h?+k.getX(a+ +b):a+ +b;for(let a=0;a<3;++a){let h=rp(j,i[a],b,c,d,!1),l=wp[0],m=wp[1],n=wp[2],k=rp(j,i[(a+1)%3],b,c,d,!1),o=h<k?up(h,k):up(k,h);if(!e.has(o)){e.add(o);f=tp(f,g+6|0);Oo(f,g,l,m,n);f[g+3|0]=wp[0];f[g+4|0]=wp[1];f[g+5|0]=wp[2];g=g+6|0}}}}this.setAttribute("position",Lo(f.slice(0,g),3))}}copy(a){super.copy(a);this.parameters=Object.assign({},a.parameters);return this}},qp=class TubeGeometry extends mj{constructor(a=void 0,b=64,c=1,d=8,e=!1){super();if(a===void 0)a=new hn(new pe(-1,-1,0),new pe(-1,1,0),new pe(1,1,0));this.type="TubeGeometry";let f=this;f.parameters={path:a,tubularSegments:b,radius:c,radialSegments:d,closed:e};let g=a.computeFrenetFrames(b,e);f.tangents=g.tangents;f.normals=g.normals;f.binormals=g.binormals;let h=+b,i=+d,j=+c,x=No(h)+1,k=Mo(i),l=new Float32Array(x*k*3|0),m=new Float32Array(x*k*3|0),n=new Float32Array(Mo(h)*k*2|0),q=new Float64Array(6*Math.max(0,Mo(h)-1)*Math.max(0,k-1)|0),r=new pe,s=0,t=!1;for(let c=0;!t;++c){t=!(c<h);let d=!t?c:e===!1?b:0;r=a.getPointAt(+d/h,r);let f=g.normals[d],n=g.binormals[d];if(k>0){let a=+f.x,b=+n.x,c=+f.y,d=+n.y,e=+f.z,g=+n.z,h=+r.x,k=+r.y,o=+r.z;for(let f=0;f<=i;++f){let u=f/i*3.141592653589793*2,n=Math.sin(u),v=-Math.cos(u),p=v*a+n*b,q=v*c+n*d,r=v*e+n*g,t=Math.sqrt(p*p+q*q+r*r),w=1/(t>0?t:1);p=p*w;q=q*w;r=r*w;Oo(m,s,p,q,r);Oo(l,s,h+j*p,k+j*q,o+j*r);s=s+3|0}}}let u=0;for(let a=0;a<=h;++a){for(let b=0;b<=i;++b){Po(n,u,a/h,b/i);u=u+2|0}}let v=0,w=+(d+1);for(let a=1;a<=h;++a){for(let b=1;b<=i;++b)v=Ro(q,v,w*(a-1)+(b-1),w*a+(b-1),w*a+b,w*(a-1)+b)}Jo(f,q,l,m,n)}copy(a){super.copy(a);this.parameters=Object.assign({},a.parameters);return this}toJSON(){let a=super.toJSON();a.path=this.parameters.path.toJSON();return a}},vp=()=>({ArcCurve:dn,CatmullRomCurve3:mn,CubicBezierCurve:jn,CubicBezierCurve3:kn,EllipseCurve:cn,LineCurve:en,LineCurve3:fn,QuadraticBezierCurve:gn,QuadraticBezierCurve3:hn,SplineCurve:ln}),zp=(a,b,c,d)=>{let e=0,f=d-1|0;for(let g=0;g<d;++g){e=e+(a[c+f|0]*b[c+g|0]-a[c+g|0]*b[c+f|0]);f=g}return e*.5},Ap=(a,b,c,d)=>{let e=c,f=(c+d|0)-1|0;while(e<f){let c=a[e];a[e]=a[f];a[f]=c;c=b[e];b[e]=b[f];b[f]=c;++e;--f}},Bp=(a,b)=>({x:new Float64Array(0),y:new Float64Array(0),start:new Int32Array(0),len:new Int32Array(0),tlen:new Int32Array(0),count:0,x:new Float64Array(a),y:new Float64Array(a),start:new Int32Array(b),len:new Int32Array(b),tlen:new Int32Array(b),count:b}),Cp=(a,b,c)=>{let d=a.extractPoints(b),h=d.shape,i=d.holes,j=i.length+1|0,e=h.length;for(let a=1;a<j;++a)e=e+i[a-1].length|0;let f=Qp;if(!c||(f.x.length|0)<e||(f.start.length|0)<j){f=Bp(e,j);if(c)Qp=f}f.count=j;let k=f.x,l=f.y,m=f.start,n=f.len,g=0;for(let a=0;a<j;++a){let c=a==0?h:i[a-1],b=c.length;m[a]=g;n[a]=b;for(let a=0;a<b;++a){let b=c[a];k[g]=+b.x;l[g]=+b.y;g=g+1|0}}let o=!(zp(k,l,0,n[0])<0);if(o)Ap(k,l,0,n[0]);if(o||c){for(let a=1;a<j;++a)if(zp(k,l,m[a],n[a])<0)Ap(k,l,m[a],n[a])}return f},Dp=(a,b,c,d,e)=>{let f=0;for(let g=0;g<a.count;++g){let h=a.len[g],i=a.start[g],j=(i+h|0)-1|0;if(h>2){let f=b?a.x[i]+c[i]*e:a.x[i],g=b?a.y[i]+d[i]*e:a.y[i],k=b?a.x[j]+c[j]*e:a.x[j],l=b?a.y[j]+d[j]*e:a.y[j];if(f==k&&g==l)--h}a.tlen[g]=h;f=f+h|0}let g=tn(f*2|0),h=un(a.count-1|0),i=0;for(let f=0;f<a.count;++f){if(f>0)h[f-1]=i>>1;let j=a.start[f],k=j+a.tlen[f]|0;for(let f=j;f<k;++f){g[i]=b?a.x[f]+c[f]*e:a.x[f];g[i+1|0]=b?a.y[f]+d[f]*e:a.y[f];i=i+2|0}}return xn(i,a.count-1|0)},Ep=(a,b)=>{if(b<=(a.length|0))return a;let c=new Float32Array(b>((a.length|0)*2|0)?b:(a.length|0)*2|0);c.set(a);return c},Fp=(a,b)=>{if(b<=(a.length|0))return a;let c=new Float64Array(b>((a.length|0)*2|0)?b:(a.length|0)*2|0);c.set(a);return c},Gp=(a,b)=>b==(a.length|0)&&b>0?a:a.slice(0,b),xp=class ShapeGeometry extends mj{constructor(a=void 0,b){if(a===void 0)a=new uo([new S(0,.5),new S(-.5,-.5),new S(.5,-.5)]);if(b===void 0)b=12;super();this.type="ShapeGeometry";let c=this;c.parameters={shapes:a,curveSegments:b};let d=Sp,e=Rp,f=Rp,g=Rp,h=0,i=0,j=Pp.isArray(a),k=j?a.length:1;for(let l=0;l<k;++l){let k=Cp(j?a[l]:a,b,!0),m=Dp(k,!1,k.x,k.y,0),n=vn(),o=0;for(let a=0;a<k.count;++a)o=o+k.tlen[a]|0;e=Ep(e,3*(h+o|0)|0);f=Ep(f,3*(h+o|0)|0);g=Ep(g,2*(h+o|0)|0);d=Fp(d,i+m|0);let p=h;for(let a=0;a<k.count;++a){let b=k.start[a],c=b+k.tlen[a]|0;for(let a=b;a<c;++a){let b=k.x[a],c=k.y[a];e[3*h|0]=b;e[(3*h|0)+1|0]=c;e[(3*h|0)+2|0]=0;f[3*h|0]=0;f[(3*h|0)+1|0]=0;f[(3*h|0)+2|0]=1;g[2*h|0]=b;g[(2*h|0)+1|0]=c;h=h+1|0}}let q=i;for(let a=0;a<m;++a)d[i+a|0]=n[a]+p|0;i=i+m|0;if(j)c.addGroup(+q,+m,+l)}Ko(c,i==(d.length|0)?d:d.slice(0,i));c.setAttribute("position",Lo(Gp(e,3*h|0),3));c.setAttribute("normal",Lo(Gp(f,3*h|0),3));c.setAttribute("uv",Lo(Gp(g,2*h|0),2))}copy(a){super.copy(a);this.parameters=Object.assign({},a.parameters);return this}toJSON(){let a=super.toJSON();Hp(this.parameters.shapes,a);return a}},Hp=(a,b)=>{let c=[];b.shapes=c;if(Pp.isArray(a)){let b=a.length;for(let d=0;d<b;++d)c.push(a[d].uuid)}else c.push(a.uuid)},Ip=(a,b)=>{let c=[],d=a.shapes.length;for(let e=0;e<d;++e)c.push(b[a.shapes[e]]);return c},Jp=(a,b,c,d)=>{let e=d;if(d==0)return 0;let h=1e-10*1e-10,f=a[c],g=b[c];for(let d=1;d<=e;d=d+1|0){let j=d%e|0,k=a[c+j|0],l=b[c+j|0],m=k-f,n=l-g,o=m*m+n*n,i=Math.max(Math.max(Math.max(Math.abs(k),Math.abs(l)),Math.abs(f)),Math.abs(g));if(o<=h*i*i){for(let d=c+j|0;d<((c+e|0)-1|0);++d){a[d]=a[d+1];b[d]=b[d+1]}e=e-1|0;d=d-1|0;continue}f=k;g=l}return e},Kp=a=>a>0?1:a<0?-1:a,Lp=(a,b,c,d,e,f,g)=>{let k=a[c],l=b[c],m=k-a[d],n=l-b[d],o=a[e]-k,p=b[e]-l,q=m*m+n*n,r=m*p-n*o,h=0,i=0,j=0;if(Math.abs(r)>2220446049250313e-31){let r=Math.sqrt(q),s=Math.sqrt(o*o+p*p),t=a[d]-n/r,u=b[d]+m/r,x=((a[e]-p/s-t)*p-(b[e]+o/s-u)*o)/(m*p-n*o);h=t+m*x-k;i=u+n*x-l;let y=h*h+i*i;if(y<=2){f[c]=h;g[c]=i;return}j=Math.sqrt(y/2)}else if(m>2220446049250313e-31?o>2220446049250313e-31:m<-2220446049250313e-31?o<-2220446049250313e-31:Kp(n)==Kp(p)){h=-n;i=m;j=Math.sqrt(q)}else{h=m;i=n;j=Math.sqrt(q/2)}f[c]=h/j;g[c]=i/j},Mp=(a,b)=>b>=0&&b<+a&&Math.floor(b)==b,Np=(a,b,c)=>Mp(b,c)?a[c|0]:0/0,Op=(a,b,c,d,e,f,g,h)=>{let i=b;for(let b=0;b<c.count;++b){let j=c.start[b],k=j+c.len[b]|0;for(let b=j;b<k;++b){a[i]=f?c.x[b]+d[b]*g:c.x[b];a[i+1|0]=f?c.y[b]+e[b]*g:c.y[b];a[i+2|0]=h;i=i+3|0}}return i},Vp=(a,b)=>{let c=3*a.nv|0;for(let d=0;d<3;++d){let f=b*3+ +d,e=Np(a.ph,a.phn,f);a.pos[c+d|0]=e;if(a.verts!==void 0)a.verts.push(Mp(a.phn,f)?e:void 0)}a.nv=a.nv+1|0},Wp=(a,b,c,d,e)=>{let f=c*3+(d?1:0);a.uv[b]=Mp(a.phn,f)?a.ph[f|0]:0;let g=c*3+(e?2:1),h=Mp(a.phn,g)?a.ph[g|0]:e?0/0:0;a.uv[b+1|0]=e?1-h:h},Xp=(a,b,c)=>{a.uv[b]=+c.x;a.uv[b+1|0]=+c.y},Yp=(a,b,c,d)=>{Vp(a,b);Vp(a,c);Vp(a,d);let e=2*(a.nv-3|0)|0;if(a.uvgen===void 0){Wp(a,e,b,!1,!1);Wp(a,e+2|0,c,!1,!1);Wp(a,e+4|0,d,!1,!1)}else{let b=+a.nv,c=a.uvgen.generateTopUV(a.geo,a.verts,b-3,b-2,b-1);Xp(a,e,c[0]);Xp(a,e+2|0,c[1]);Xp(a,e+4|0,c[2])}},yp=class ExtrudeGeometry extends mj{constructor(a=void 0,b){if(a===void 0)a=new uo([new S(.5,.5),new S(-.5,.5),new S(-.5,-.5),new S(.5,-.5)]);if(b===void 0)b={};super();this.type="ExtrudeGeometry";let c=this;c.parameters={shapes:a,options:b};let f=Pp.isArray(a)?a:[a],g={geo:null,pos:new Float32Array(0),uv:new Float32Array(0),nv:0,verts:null,uvgen:null,ph:new Float64Array(0),phn:0,geo:c,pos:Rp,uv:Rp,nv:0,verts:void 0,uvgen:void 0,ph:Sp,phn:0},e=f.length;for(let a=0;a<e;++a){{let y=f[a],z=b,A=g.geo,B=z.curveSegments!==void 0?z.curveSegments:12,C=z.steps!==void 0?z.steps:1,c=+C,D=z.depth!==void 0?+z.depth:1,d=z.bevelEnabled!==void 0?!!z.bevelEnabled:!0,e=z.bevelThickness!==void 0?+z.bevelThickness:.2,h=z.bevelSize!==void 0?+z.bevelSize:e-.1,i=z.bevelOffset!==void 0?+z.bevelOffset:0,j=z.bevelSegments!==void 0?+z.bevelSegments:3,E=z.extrudePath,F=z.UVGenerator;if(F!==void 0&&g.verts===void 0){let a=[];for(let b=0;b<(3*g.nv|0);++b)a.push(g.pos[b]);g.verts=a}g.uvgen=F;let k=!!E,l,m;if(k){l=E.getSpacedPoints(C);d=!1;let a=!!E.isCatmullRomCurve3&&E.closed;m=E.computeFrenetFrames(C,a)}if(!d){j=0;e=0;h=0;i=0}let n=Cp(y,B,!1),o=0;for(let a=0;a<n.count;++a){n.len[a]=Jp(n.x,n.y,n.start[a],n.len[a]);o=o+n.len[a]|0}let p=new Float64Array(n.x.length|0),q=new Float64Array(n.x.length|0);for(let a=0;a<n.count;++a){let b=n.start[a],c=n.len[a];for(let a=0;a<c;++a){let f,g,h,i,d=a==0?c-1|0:a-1,e=a+1==c?0:a+1;Lp((f=n.x,g=n.y,h=b+a|0,i=b+d|0,f),g,h,i,b+e|0,p,q)}}let r=0,s=0;g.phn=0;if(j==0)r=Dp(n,!1,p,q,0);else{let a=!1;for(let b=0;b<j;++b){let c=b/j,d=e*Math.cos(c*3.141592653589793/2),f=h*Math.sin(c*3.141592653589793/2)+i;g.ph=Fp(g.ph,s+(3*o|0)|0);s=Op(g.ph,s,n,p,q,!0,f,-d);if(c==0){a=!0;r=Dp(n,!0,p,q,f)}}for(let a=0;a<n.count;++a)n.tlen[a]=n.len[a];if(!a)r=0}let G=h+i;for(let a=0;a==0||a<=c;++a){g.ph=Fp(g.ph,s+(3*o|0)|0);if(!k)s=Op(g.ph,s,n,p,q,d,G,a==0?0:D/c*a);else{let o=m.normals[a],p=m.binormals[a],q=l[a],b=+o.x,c=+o.y,d=+o.z,e=+p.x,f=+p.y,h=+p.z,i=+q.x,j=+q.y,k=+q.z;for(let a=0;a<n.count;++a){let l=n.start[a],m=l+n.len[a]|0;for(let a=l;a<m;++a){let l=n.x[a],m=n.y[a];g.ph[s]=i+b*l+e*m;g.ph[s+1|0]=j+c*l+f*m;g.ph[s+2|0]=k+d*l+h*m;s=s+3|0}}}}for(let a=j-1;a>=0;--a){let b=a/j,c=e*Math.cos(b*3.141592653589793/2),d=h*Math.sin(b*3.141592653589793/2)+i;g.ph=Fp(g.ph,s+(3*o|0)|0);s=Op(g.ph,s,n,p,q,!0,d,D+c)}g.phn=s;let H=c+j*2,t=No(H),u=0;for(let a=0;a<n.count;++a)u=u+n.tlen[a]|0;let I=(g.nv+(2*r|0)|0)+(6*(t*+u|0)|0)|0;g.pos=Ep(g.pos,3*I|0);g.uv=Ep(g.uv,2*I|0);let v=vn(),w=g.nv,J=+o*H;for(let a=0;a<r;a=a+3|0)Yp(g,+v[a+2|0],+v[a+1],+v[a]);for(let a=0;a<r;a=a+3|0)Yp(g,+v[a]+J,+v[a+1]+J,+v[a+2|0]+J);A.addGroup(+w,g.nv-w|0,0);w=g.nv;let x=0;for(let a=0;a<n.count;++a){let b=n.tlen[a];for(let a=b-1|0;a>=0;--a){let c=x+a|0,d=x+(a==0?b-1|0:a-1)|0;for(let a=0;a<H;++a){let b=+o*a,e=+o*(a+1),f=+c+b,h=+d+b,i=+d+e,j=+c+e;Vp(g,f);Vp(g,h);Vp(g,j);Vp(g,h);Vp(g,i);Vp(g,j);let k=2*(g.nv-6|0)|0;if(g.uvgen===void 0){let a=Np(g.ph,g.phn,f*3),b=Np(g.ph,g.phn,f*3+1),c=Np(g.ph,g.phn,h*3),e=!(Math.abs(b-Np(g.ph,g.phn,h*3+1))<Math.abs(a-c));Wp(g,k,f,e,!0);Wp(g,k+2|0,h,e,!0);Wp(g,k+4|0,j,e,!0);Wp(g,k+6|0,h,e,!0);Wp(g,k+8|0,i,e,!0);Wp(g,k+10|0,j,e,!0)}else{let a=+g.nv,b=g.uvgen.generateSideWallUV(g.geo,g.verts,a-6,a-3,a-2,a-1);Xp(g,k,b[0]);Xp(g,k+2|0,b[1]);Xp(g,k+4|0,b[3]);Xp(g,k+6|0,b[1]);Xp(g,k+8|0,b[2]);Xp(g,k+10|0,b[3])}}}x=x+b|0}A.addGroup(+w,g.nv-w|0,1)}}c.setAttribute("position",Lo(Gp(g.pos,3*g.nv|0),3));c.setAttribute("uv",Lo(Gp(g.uv,2*g.nv|0),2));c.computeVertexNormals()}copy(a){super.copy(a);this.parameters=Object.assign({},a.parameters);return this}toJSON(){let a=super.toJSON(),b=this.parameters,c=b.options;Hp(b.shapes,a);a.options=Object.assign({},c);if(c.extrudePath!==void 0)a.options.extrudePath=c.extrudePath.toJSON();return a}},Zp=class Fog{constructor(a,b=1,c=1e3){this.isFog=!0;this.name="";this.color=new bg(a,void 0,void 0);this.near=b;this.far=c}clone(){return new Zp(this.color,this.near,this.far)}toJSON(){return{type:"Fog",name:this.name,color:this.color.getHex(),near:this.near,far:this.far}}},$p=class FogExp2{constructor(a,b=25e-5){this.isFogExp2=!0;this.name="";this.color=new bg(a,void 0,void 0);this.density=b}clone(){return new $p(this.color,this.density)}toJSON(){return{type:"FogExp2",name:this.name,color:this.color.getHex(),density:this.density}}},_p=class Scene extends Ck{constructor(){super();this.isScene=!0;this.type="Scene";this.background=null;this.environment=null;this.fog=null;this.backgroundBlurriness=0;this.backgroundIntensity=1;this.backgroundRotation=new je;this.environmentIntensity=1;this.environmentRotation=new je;this.overrideMaterial=null;let a=this,b=globalThis.__THREE_DEVTOOLS__;if(b!==void 0){let d,c=globalThis.CustomEvent;b.dispatchEvent(new ((d={detail:a},c))("observe",d))}}toJSON(a){let b=this,c=super.toJSON(a);if(b.fog!==null)c.object.fog=b.fog.toJSON();c.object.backgroundBlurriness=b.backgroundBlurriness;c.object.backgroundIntensity=b.backgroundIntensity;c.object.backgroundRotation=b.backgroundRotation.toArray();c.object.environmentIntensity=b.environmentIntensity;c.object.environmentRotation=b.environmentRotation.toArray();return c}},aq=class Light extends Ck{constructor(a,b=1){super();this.isLight=!0;this.type="Light";this.color=new bg(a,void 0,void 0);this.intensity=b}toJSON(a){let b=this,c=super.toJSON(a);c.object.color=b.color.getHex();c.object.intensity=b.intensity;return c}},bq=(a,b,c)=>{Ek(a,b,c);a.color.copy(b.color);a.intensity=b.intensity;return a},cq=class HemisphereLight extends aq{constructor(a,b,c){super(a,c);this.isHemisphereLight=!0;this.type="HemisphereLight";this.position.copy(Ck.DEFAULT_UP);this.updateMatrix();this.groundColor=new bg(b,void 0,void 0)}toJSON(a){let b=this,c=super.toJSON(a);c.object.groundColor=b.groundColor.getHex();return c}},dq=class Camera extends Ck{constructor(){super();this.isCamera=!0;this.type="Camera";this.matrixWorldInverse=ce();this.projectionMatrix=ce();this.projectionMatrixInverse=ce();this.coordinateSystem=2e3;this._reversedDepth=!1}getWorldDirection(a){return super.getWorldDirection(a).negate()}updateMatrixWorld(a){super.updateMatrixWorld(a);eq(this)}updateWorldMatrix(a,b,c=!1){super.updateWorldMatrix(a,b,c);eq(this)}},eq=a=>{let b=a.matrixWorld;b.decompose(gq,hq,iq);if(iq.x==1&&iq.y==1&&iq.z==1)a.matrixWorldInverse.copy(b).invert();else{let c,b=a.matrixWorldInverse;(c=iq.set(1,1,1),b).compose(gq,hq,c).invert()}},fq=(a,b,c)=>{let f,h,j;Ek(a,b,c);let e=a.matrixWorldInverse;(f=b.matrixWorldInverse,e).copy(f);let g=a.projectionMatrix;(h=b.projectionMatrix,g).copy(h);let i=a.projectionMatrixInverse;(j=b.projectionMatrixInverse,i).copy(j);a.coordinateSystem=b.coordinateSystem;return a},kq=class PerspectiveCamera extends dq{constructor(a=50,b=1,c=.1,d=2e3){super();this.isPerspectiveCamera=!0;this.type="PerspectiveCamera";this.fov=a;this.zoom=1;this.near=c;this.far=d;this.focus=10;this.aspect=b;this.view=null;this.filmGauge=35;this.filmOffset=0;this.updateProjectionMatrix()}setFocalLength(a){let b=this;b.fov=O*2*Math.atan(.5*b.getFilmHeight()/a);b.updateProjectionMatrix()}getFocalLength(){let a=this,b=Math.tan(N*.5*a.fov);return.5*a.getFilmHeight()/b}getEffectiveFOV(){let a=this;return O*2*Math.atan(Math.tan(N*.5*a.fov)/a.zoom)}getFilmWidth(){let a=this;return a.filmGauge*Math.min(a.aspect,1)}getFilmHeight(){let a=this;return a.filmGauge/Math.max(a.aspect,1)}getViewBounds(a,b,c){let h,k,d=this.projectionMatrixInverse;if(lq===null)lq=new pe;let e=lq;e.set(-1,-1,.5).applyMatrix4(d);let g=b.set(e.x,e.y);(h=-a/e.z,g).multiplyScalar(h);e.set(1,1,.5).applyMatrix4(d);let j=c.set(e.x,e.y);(k=-a/e.z,j).multiplyScalar(k)}getViewSize(a,b){if(mq===null){mq=new S;nq=new S}this.getViewBounds(a,mq,nq);return b.subVectors(nq,mq)}setViewOffset(a,b,c,d,e,f){let g=this;g.aspect=a/b;let h=g.view;if(h===null)g.view={enabled:!0,fullWidth:a,fullHeight:b,offsetX:c,offsetY:d,width:e,height:f};else{h.enabled=!0;h.fullWidth=a;h.fullHeight=b;h.offsetX=c;h.offsetY=d;h.width=e;h.height=f}g.updateProjectionMatrix()}clearViewOffset(){let a=this;if(a.view!==null)a.view.enabled=!1;a.updateProjectionMatrix()}updateProjectionMatrix(){let a=this,b=a.near,c=b*Math.tan(N*.5*a.fov)/a.zoom,d=2*c,e=a.aspect*d,f=-.5*e,i=a.view;if(i!==null&&i.enabled){let a=i.fullWidth,b=i.fullHeight;f=f+i.offsetX*e/a;c=c-i.offsetY*d/b;e=e*(i.width/a);d=d*(i.height/b)}let g=a.filmOffset;if(g!=0)f=f+b*g/a.getFilmWidth();let h=a.projectionMatrix;h.makePerspective(f,f+e,c,c-d,b,a.far,a.coordinateSystem,a.reversedDepth);a.projectionMatrixInverse.copy(h).invert()}toJSON(a){let b=this,c=super.toJSON(a),d=c.object;d.fov=b.fov;d.zoom=b.zoom;d.near=b.near;d.far=b.far;d.focus=b.focus;d.aspect=b.aspect;if(b.view!==null)d.view=Object.assign({},b.view);d.filmGauge=b.filmGauge;d.filmOffset=b.filmOffset;return c}},oq=class LightShadow{constructor(a){this.camera=a;this.intensity=1;this.bias=0;this.biasNode=null;this.normalBias=0;this.radius=1;this.blurSamples=8;this.mapSize=new S(512,512);this.mapType=1009;this.map=null;this.mapPass=null;this.matrix=ce();this.autoUpdate=!0;this.needsUpdate=!1;this._frustum=new Nf;this._frameExtents=new S(1,1);this._viewportCount=1;this._viewports=[new xe(0,0,1,1)]}getViewportCount(){return this._viewportCount}getCamera(){return this.camera}getFrustum(){return this._frustum}updateMatrices(a){let b=this,c=this.camera;qq.setFromMatrixPosition(a.matrixWorld);c.position.copy(qq);rq.setFromMatrixPosition(a.target.matrixWorld);c.lookAt(rq);c.updateMatrixWorld();b._updateMatrix(c,b.matrix,b._frustum)}_updateMatrix(a,b,c,d){pq.multiplyMatrices(a.projectionMatrix,a.matrixWorldInverse);c.setFromProjectionMatrix(pq,a.coordinateSystem,a.reversedDepth);let f=this._frameExtents,e=!!d,g=e?d.z/f.x:1,h=e?d.w/f.y:1,i=e?d.x/f.x:0,j=e?d.y/f.y:0;if(a.coordinateSystem===2001||a.reversedDepth)b.set(.5*g,0,0,.5*g+i,0,.5*h,0,.5*h+j,0,0,1,0,0,0,0,1);else b.set(.5*g,0,0,.5*g+i,0,.5*h,0,.5*h+j,0,0,.5,.5,0,0,0,1);b.multiply(pq)}getViewport(a){return this._viewports[a]}getFrameExtents(){return this._frameExtents}dispose(){if(this.map)this.map.dispose();if(this.mapPass)this.mapPass.dispose()}copy(a){this.camera=a.camera.clone();this.intensity=a.intensity;this.bias=a.bias;this.radius=a.radius;this.autoUpdate=a.autoUpdate;this.needsUpdate=a.needsUpdate;this.normalBias=a.normalBias;this.blurSamples=a.blurSamples;this.mapSize.copy(a.mapSize);this.mapType=a.mapType;this.biasNode=a.biasNode;return this}clone(){let a=this;return new a.constructor().copy(a)}toJSON(){let a=this,b={intensity:this.intensity,bias:this.bias,normalBias:this.normalBias,radius:this.radius,blurSamples:this.blurSamples,mapSize:a.mapSize.toArray(),mapType:this.mapType,camera:this.camera.toJSON(!1).object};delete b.camera.matrix;return b}},sq=class SpotLightShadow extends oq{constructor(){super(new kq(50,1,.5,500));this.isSpotLightShadow=!0;this.focus=1;this.aspect=1}updateMatrices(a){let b=this,c=this.camera,d=O*2*a.angle*b.focus,e=b.mapSize.width/b.mapSize.height*b.aspect,f=a.distance?a.distance:c.far;if(d!==c.fov||e!==c.aspect||f!==c.far){c.fov=d;c.aspect=e;c.far=f;c.updateProjectionMatrix()}super.updateMatrices(a)}copy(a){super.copy(a);let b=this;b.focus=a.focus;b.aspect=a.aspect;return this}toJSON(){let a=this,b=super.toJSON();b.focus=a.focus;b.aspect=a.aspect;return b}},tq=class SpotLight extends aq{constructor(a,b,c=0,d,e,f){if(d===void 0)d=Math.PI/3;if(e===void 0)e=0;if(f===void 0)f=2;super(a,b);this.isSpotLight=!0;this.type="SpotLight";this.position.copy(Ck.DEFAULT_UP);this.updateMatrix();this.target=new Ck;this.distance=c;this.angle=d;this.penumbra=e;this.decay=f;this.map=null;this.shadow=new sq}dispose(){super.dispose();this.shadow.dispose()}toJSON(a){let b=this,c=super.toJSON(a);c.object.distance=b.distance;c.object.angle=b.angle;c.object.decay=b.decay;c.object.penumbra=b.penumbra;c.object.target=b.target.uuid;if(b.map&&b.map.isTexture)c.object.map=b.map.toJSON(a).uuid;c.object.shadow=b.shadow.toJSON();return c}},vq=class PointLightShadow extends oq{constructor(){super(new kq(90,1,.5,500));this.isPointLightShadow=!0}},wq=class PointLight extends aq{constructor(a,b,c=0,d=2){super(a,b);this.isPointLight=!0;this.type="PointLight";this.distance=c;this.decay=d;this.shadow=new vq}dispose(){super.dispose();this.shadow.dispose()}toJSON(a){let b=this,c=super.toJSON(a);c.object.distance=b.distance;c.object.decay=b.decay;c.object.shadow=b.shadow.toJSON();return c}},yq=class OrthographicCamera extends dq{constructor(a=-1,b=1,c=1,d=-1,e=.1,f=2e3){super();this.isOrthographicCamera=!0;this.type="OrthographicCamera";this.zoom=1;this.view=null;this.left=a;this.right=b;this.top=c;this.bottom=d;this.near=e;this.far=f;this.updateProjectionMatrix()}setViewOffset(a,b,c,d,e,f){let g=this,h=g.view;if(h===null)g.view={enabled:!0,fullWidth:a,fullHeight:b,offsetX:c,offsetY:d,width:e,height:f};else{h.enabled=!0;h.fullWidth=a;h.fullHeight=b;h.offsetX=c;h.offsetY=d;h.width=e;h.height=f}g.updateProjectionMatrix()}clearViewOffset(){let a=this;if(a.view!==null)a.view.enabled=!1;a.updateProjectionMatrix()}updateProjectionMatrix(){let a=this,b=a.left,c=a.right,d=a.top,e=a.bottom,f=a.zoom,l=(c-b)/(2*f),m=(d-e)/(2*f),n=(c+b)/2,o=(d+e)/2,g=n-l,h=n+l,i=o+m,j=o-m,p=a.view;if(p!==null&&p.enabled){let a=(c-b)/p.fullWidth/f,k=(d-e)/p.fullHeight/f;g=g+a*p.offsetX;h=g+a*p.width;i=i-k*p.offsetY;j=i-k*p.height}let k=a.projectionMatrix;k.makeOrthographic(g,h,i,j,a.near,a.far,a.coordinateSystem,a.reversedDepth);a.projectionMatrixInverse.copy(k).invert()}toJSON(a){let b=this,c=super.toJSON(a),d=c.object;d.zoom=b.zoom;d.left=b.left;d.right=b.right;d.top=b.top;d.bottom=b.bottom;d.near=b.near;d.far=b.far;if(b.view!==null)d.view=Object.assign({},b.view);return c}},zq=class DirectionalLightShadow extends oq{constructor(){super(new yq(-5,5,5,-5,.5,500));this.isDirectionalLightShadow=!0}},Aq=class DirectionalLight extends aq{constructor(a,b){super(a,b);this.isDirectionalLight=!0;this.type="DirectionalLight";this.position.copy(Ck.DEFAULT_UP);this.updateMatrix();this.target=new Ck;this.shadow=new zq}dispose(){super.dispose();this.shadow.dispose()}toJSON(a){let b=this,c=super.toJSON(a);c.object.shadow=b.shadow.toJSON();c.object.target=b.target.uuid;return c}},Bq=class AmbientLight extends aq{constructor(a,b){super(a,b);this.isAmbientLight=!0;this.type="AmbientLight"}},Cq=class RectAreaLight extends aq{constructor(a,b,c=10,d=10){super(a,b);this.isRectAreaLight=!0;this.type="RectAreaLight";this.width=c;this.height=d}toJSON(a){let b=this,c=super.toJSON(a);c.object.width=b.width;c.object.height=b.height;return c}},Eq=class LightProbe extends aq{constructor(a=void 0,b){if(a===void 0)a=new Wf;if(b===void 0)b=1;super(void 0,b);this.isLightProbe=!0;this.type="LightProbe";this.sh=a}toJSON(a){let b=this,c=super.toJSON(a);c.object.sh=b.sh.toArray();return c}},Gq=a=>{if(Tq===void 0)Tq=Object.setPrototypeOf({BoxGeometry:Ho,PlaneGeometry:Go,SphereGeometry:Io,CircleGeometry:Wo,RingGeometry:Xo,CylinderGeometry:Yo,ConeGeometry:Zo,TorusGeometry:$o,TorusKnotGeometry:_o,LatheGeometry:dp,CapsuleGeometry:ep,PolyhedronGeometry:fp,TetrahedronGeometry:gp,OctahedronGeometry:hp,IcosahedronGeometry:ip,DodecahedronGeometry:jp,EdgesGeometry:op,WireframeGeometry:pp,TubeGeometry:qp,ShapeGeometry:xp,ExtrudeGeometry:yp},null);return Tq[a]},Hq=function(a,b){Uq[a]=b},Jq=a=>{if(a.data)return{data:i(a.type,a.data),width:a.width,height:a.height};return null},Kq=(a,b)=>Vq.test(b)?b:a.resourcePath+b,Lq=(a,b)=>{if(typeof a=="number")return a;warn("ObjectLoader.parseTexture: Constant should be in numeric form.",a);let c;if(b==0)c={UVMapping:300,CubeReflectionMapping:301,CubeRefractionMapping:302,EquirectangularReflectionMapping:303,EquirectangularRefractionMapping:304};else if(b==1)c={RepeatWrapping:1e3,ClampToEdgeWrapping:1001,MirroredRepeatWrapping:1002};else c={NearestFilter:1003,NearestMipmapNearestFilter:1004,NearestMipmapLinearFilter:1005,LinearFilter:1006,LinearMipmapNearestFilter:1007,LinearMipmapLinearFilter:1008};return c[a]},Mq=(a,b,c)=>{let d=a[b];if(d===void 0)warn("ObjectLoader: Undefined "+c,b);return d},Nq=(a,b)=>{if(b===void 0)return;if(Sq.isArray(b)){let c=[],d=b.length;for(let e=0;e<d;++e)c.push(Mq(a,b[e],"material"));return c}return Mq(a,b,"material")},Oq=async(a,b,c)=>{if(typeof c=="string")return await b.loadAsync(Kq(a,c));return Jq(c)},Pq=a=>a instanceof HTMLImageElement?a:new _i(a.data,a.width,a.height),Rq=a=>a===void 0||a.type===void 0||a.type.toLowerCase()==="geometry",Fq=class ObjectLoader extends vh{constructor(a){super(a)}load(a,b,c,d){let e=this,g=this.path===""?yh(a):this.path;if(!this.resourcePath)this.resourcePath=g;Kh(this).load(a,c=>{let f=null;try{f=JSON.parse(c)}catch(b){if(d!==void 0)d(b);error("ObjectLoader: Can't parse "+a+".",b.message);return}if(Rq(f.metadata)){if(d!==void 0)d(new Error("THREE.ObjectLoader: Can't load "+a));error("ObjectLoader: Can't load "+a);return}e.parse(f,b)},c,d)}loadAsync(a,b){return(async(a,b,c)=>{let f=a.path===""?yh(b):a.path;if(!a.resourcePath)a.resourcePath=f;let g=await Kh(a).loadAsync(b,c),e;try{e=JSON.parse(g)}catch(a){throw new Error("THREE.ObjectLoader: Can't parse "+b+". "+a.message)}if(Rq(e.metadata))throw new Error("THREE.ObjectLoader: Can't load "+b);return await a.parseAsync(e)})(this,a,b)}parse(a,b){let c=this,d,e=c.parseAnimations(a.animations),f=c.parseShapes(a.shapes),g=c.parseGeometries(a.geometries,f),h=c.parseImages(a.images,()=>{if(b!==void 0)b(d)}),i=c.parseTextures(a.textures,h),j=c.parseMaterials(a.materials,i);d=c.parseObject(a.object,g,j,i,e);let k=c.parseSkeletons(a.skeletons,d);c.bindSkeletons(d,k);c.bindLightTargets(d);if(b!==void 0){let a=!1;for(let b in h)if(h[b].data instanceof HTMLImageElement){a=!0;break}if(!a)b(d)}return d}async parseAsync(a){let b=this,c=b.parseAnimations(a.animations),d=b.parseShapes(a.shapes),e=b.parseGeometries(a.geometries,d),j=await b.parseImagesAsync(a.images),f=b.parseTextures(a.textures,j),g=b.parseMaterials(a.materials,f),h=b.parseObject(a.object,e,g,f,c),i=b.parseSkeletons(a.skeletons,h);b.bindSkeletons(h,i);b.bindLightTargets(h);return h}parseShapes(a){let b={};if(a!==void 0){let c=a.length;for(let d=0;d<c;++d){let c=new uo(void 0).fromJSON(a[d]);b[c.uuid]=c}}return b}parseSkeletons(a,b){let d={},e={};b.traverse(a=>{if(a.isBone)e[a.uuid]=a});if(a!==void 0){let b=a.length;for(let c=0;c<b;++c){let b=new Vm().fromJSON(a[c],e);d[b.uuid]=b}}return d}parseGeometries(a,b){let c={};if(a!==void 0){let d=new Fj(void 0),e=a.length;for(let f=0;f<e;++f){let e,g=a[f],h=g.type;if(h==="BufferGeometry"||h==="InstancedBufferGeometry")e=d.parse(g);else if(Gq(h)!==void 0)e=Gq(h).fromJSON(g,b);else if(Reflect.has(Uq,h))e=Uq[h].fromJSON(g,b);else warn("ObjectLoader: Unknown geometry type \""+h+"\". Use .registerGeometry() before starting the deserialization process.");e.uuid=g.uuid;if(g.name!==void 0)e.name=g.name;if(g.userData!==void 0)e.userData=g.userData;c[g.uuid]=e}}return c}parseMaterials(a,b){let c={},d={};if(a!==void 0){let e=new uk(void 0);e.setTextures(b);let f=a.length;for(let b=0;b<f;++b){let f=a[b],g=f.uuid;if(c[g]===void 0)c[g]=e.parse(f);d[g]=c[g]}}return d}parseAnimations(a){let b={};if(a!==void 0){let c=ti;for(let d=0;d<a.length;++d){let e=c.parse(a[d]);b[e.uuid]=e}}return b}parseImages(a,b){let c=this,d={};if(a!==void 0&&a.length>0){let e=new Nh(new th(b,void 0,void 0));e.setPriority(this.priority);e.setCache(this.cache);e.setCrossOrigin(this.crossOrigin);let f=c.manager,g=a=>{if(typeof a=="string"){let b=f.resolveURL(Kq(c,a));f.itemStart(b);return e.load(b,()=>{f.itemEnd(b)},void 0,()=>{f.itemError(b);f.itemEnd(b)})}return Jq(a)},h=a.length;for(let b=0;b<h;++b){let c=a[b],e=c.url;if(Sq.isArray(e)){let a=[],b=e.length;for(let c=0;c<b;++c){let b=g(e[c]);if(b!==null)a.push(Pq(b))}d[c.uuid]=new Ki(a)}else d[c.uuid]=new Ki(g(c.url))}}return d}async parseImagesAsync(a){let b=this,c={};if(a!==void 0&&a.length>0){let d=new Nh(b.manager);d.setPriority(b.priority);d.setCache(b.cache);d.setCrossOrigin(b.crossOrigin);let e=a.length;for(let f=0;f<e;++f){let e=a[f],g=e.url;if(Sq.isArray(g)){let a=[],f=g.length;for(let c=0;c<f;++c){let e=await Oq(b,d,g[c]);if(e!==null)a.push(Pq(e))}c[e.uuid]=new Ki(a)}else{let a=await Oq(b,d,e.url);c[e.uuid]=new Ki(a)}}}return c}parseTextures(a,b){let c={};if(a!==void 0){let d=a.length;for(let e=0;e<d;++e){let f=a[e];if(f.image===void 0)warn("ObjectLoader: No \"image\" specified for",f.uuid);if(b[f.image]===void 0)warn("ObjectLoader: Undefined image",f.image);let g=b[f.image],h=g.data,d;if(Sq.isArray(h)){d=new Vi;if(h.length==6)d.needsUpdate=!0}else{if(h&&h.data)d=new _i;else d=new Qi;if(h)d.needsUpdate=!0}d.source=g;d.uuid=f.uuid;if(f.name!==void 0)d.name=f.name;if(f.mapping!==void 0)d.mapping=Lq(f.mapping,0);if(f.channel!==void 0)d.channel=f.channel;if(f.offset!==void 0)d.offset.fromArray(f.offset);if(f.repeat!==void 0)d.repeat.fromArray(f.repeat);if(f.center!==void 0)d.center.fromArray(f.center);if(f.rotation!==void 0)d.rotation=f.rotation;let i=f.wrap;if(i!==void 0){d.wrapS=Lq(i[0],1);d.wrapT=Lq(i[1],1)}if(f.format!==void 0)d.format=f.format;if(f.internalFormat!==void 0)d.internalFormat=f.internalFormat;if(f.type!==void 0)d.type=f.type;if(f.colorSpace!==void 0)d.colorSpace=f.colorSpace;if(f.minFilter!==void 0)d.minFilter=Lq(f.minFilter,2);if(f.magFilter!==void 0)d.magFilter=Lq(f.magFilter,2);if(f.anisotropy!==void 0)d.anisotropy=f.anisotropy;if(f.flipY!==void 0)d.flipY=f.flipY;if(f.generateMipmaps!==void 0)d.generateMipmaps=f.generateMipmaps;if(f.mipmapsAutoUpdate!==void 0)d.mipmapsAutoUpdate=f.mipmapsAutoUpdate;if(f.premultiplyAlpha!==void 0)d.premultiplyAlpha=f.premultiplyAlpha;if(f.unpackAlignment!==void 0)d.unpackAlignment=f.unpackAlignment;if(f.compareFunction!==void 0)d.compareFunction=f.compareFunction;if(f.normalized!==void 0)d.normalized=f.normalized;if(f.userData!==void 0)d.userData=f.userData;c[f.uuid]=d}}return c}parseObject(a,b,c,d,e){let f=this,g,h=a.type;if(h==="Scene"){g=new _p;let b=a.background;if(b!==void 0)if(typeof b=="number"&&(b-b==0&&Math.trunc(b)==b))g.background=new bg(b);else g.background=Mq(d,b,"texture");if(a.environment!==void 0)g.environment=Mq(d,a.environment,"texture");let c=a.fog;if(c!==void 0){if(c.type==="Fog")g.fog=new Zp(c.color,c.near,c.far);else if(c.type==="FogExp2")g.fog=new $p(c.color,c.density);if(c.name!=="")g.fog.name=c.name}if(a.backgroundBlurriness!==void 0)g.backgroundBlurriness=a.backgroundBlurriness;if(a.backgroundIntensity!==void 0)g.backgroundIntensity=a.backgroundIntensity;if(a.backgroundRotation!==void 0)g.backgroundRotation.fromArray(a.backgroundRotation);if(a.environmentIntensity!==void 0)g.environmentIntensity=a.environmentIntensity;if(a.environmentRotation!==void 0)g.environmentRotation.fromArray(a.environmentRotation)}else if(h==="PerspectiveCamera"){g=new kq(a.fov,a.aspect,a.near,a.far);if(a.focus!==void 0)g.focus=a.focus;if(a.zoom!==void 0)g.zoom=a.zoom;if(a.filmGauge!==void 0)g.filmGauge=a.filmGauge;if(a.filmOffset!==void 0)g.filmOffset=a.filmOffset;if(a.view!==void 0)g.view=Object.assign({},a.view)}else if(h==="OrthographicCamera"){g=new yq(a.left,a.right,a.top,a.bottom,a.near,a.far);if(a.zoom!==void 0)g.zoom=a.zoom;if(a.view!==void 0)g.view=Object.assign({},a.view)}else if(h==="AmbientLight")g=new Bq(a.color,a.intensity);else if(h==="DirectionalLight"){g=new Aq(a.color,a.intensity);let b=a.target;g.target=b?b:""}else if(h==="PointLight")g=new wq(a.color,a.intensity,a.distance,a.decay);else if(h==="RectAreaLight")g=new Cq(a.color,a.intensity,a.width,a.height);else if(h==="SpotLight"){g=new tq(a.color,a.intensity,a.distance,a.angle,a.penumbra,a.decay);let b=a.target;g.target=b?b:"";if(a.map!==void 0)g.map=Mq(d,a.map,"texture")}else if(h==="HemisphereLight")g=new cq(a.color,a.groundColor,a.intensity);else if(h==="LightProbe"){let c,d;g=new Eq((c=new Wf,(d=a.sh,c).fromArray(d)),a.intensity)}else if(h==="SkinnedMesh"){g=new Nm(Mq(b,a.geometry,"geometry"),Nq(c,a.material));if(a.bindMode!==void 0)g.bindMode=a.bindMode;if(a.bindMatrix!==void 0)g.bindMatrix.fromArray(a.bindMatrix);if(a.skeleton!==void 0)g.skeleton=a.skeleton}else if(h==="Mesh")g=new bl(Mq(b,a.geometry,"geometry"),Nq(c,a.material));else if(h==="InstancedMesh"){let d=Mq(b,a.geometry,"geometry"),e=Nq(c,a.material),f=a.instanceMatrix,h=a.instanceColor;g=new ql(d,e,a.count);g.instanceMatrix=new fh(i("Float32Array",f.array),16);if(h!==void 0)g.instanceColor=new fh(i("Float32Array",h.array),h.itemSize)}else if(h==="BatchedMesh"){let e=Mq(b,a.geometry,"geometry"),f=Nq(c,a.material);g=new Cl(a.maxInstanceCount,a.maxVertexCount,a.maxIndexCount,f);g.geometry=e;g.perObjectFrustumCulled=a.perObjectFrustumCulled;g.sortObjects=a.sortObjects;g._drawRanges=a.drawRanges;g._reservedRanges=a.reservedRanges;g._geometryInfo=a.geometryInfo.map(a=>{let b=null,c=null;if(a.boundingBox!==void 0){let c=new Oe;c.fromJSON(a.boundingBox);b=c}if(a.boundingSphere!==void 0){let b=new Ke;b.fromJSON(a.boundingSphere);c=b}let d=Object.assign({},a);d.boundingBox=b;d.boundingSphere=c;return d});g._instanceInfo=a.instanceInfo;g._availableInstanceIds=a.availableInstanceIds;g._availableGeometryIds=a.availableGeometryIds;g._nextIndexStart=a.nextIndexStart;g._nextVertexStart=a.nextVertexStart;g._geometryCount=a.geometryCount;g._maxInstanceCount=a.maxInstanceCount;g._maxVertexCount=a.maxVertexCount;g._maxIndexCount=a.maxIndexCount;g._geometryInitialized=a.geometryInitialized;g._matricesTexture=Mq(d,a.matricesTexture.uuid,"texture");g._indirectTexture=Mq(d,a.indirectTexture.uuid,"texture");if(a.colorsTexture!==void 0)g._colorsTexture=Mq(d,a.colorsTexture.uuid,"texture");if(a.boundingSphere!==void 0){let b=new Ke;b.fromJSON(a.boundingSphere);g.boundingSphere=b}if(a.boundingBox!==void 0){let b=new Oe;b.fromJSON(a.boundingBox);g.boundingBox=b}}else if(h==="LOD")g=new Km;else if(h==="Line")g=new vm(Mq(b,a.geometry,"geometry"),Nq(c,a.material));else if(h==="LineLoop")g=new Gm(Mq(b,a.geometry,"geometry"),Nq(c,a.material));else if(h==="LineSegments")g=new Hm(Mq(b,a.geometry,"geometry"),Nq(c,a.material));else if(h==="PointCloud"||h==="Points")g=new om(Mq(b,a.geometry,"geometry"),Nq(c,a.material));else if(h==="Sprite"){g=new am(Nq(c,a.material));if(a.center!==void 0)g.center.fromArray(a.center)}else if(h==="Group")g=new al;else if(h==="Bone")g=new Um;else g=new Ck;g.uuid=a.uuid;if(a.name!==void 0)g.name=a.name;if(a.pivot!==void 0){let b=new pe;b.fromArray(a.pivot);g.pivot=b}let j=a.matrix;if(j!==void 0){g.matrix.fromArray(j);if(a.matrixAutoUpdate!==void 0)g.matrixAutoUpdate=a.matrixAutoUpdate;if(g.matrixAutoUpdate){g.matrix.decompose(g.position,g.quaternion,g.scale);if(g.pivot!==null)g.position.copy(g.pivot).applyMatrix4(g.matrix).sub(g.pivot)}}else{if(a.position!==void 0)g.position.fromArray(a.position);if(a.rotation!==void 0)g.rotation.fromArray(a.rotation);if(a.quaternion!==void 0)g.quaternion.fromArray(a.quaternion);if(a.scale!==void 0)g.scale.fromArray(a.scale)}if(a.up!==void 0)g.up.fromArray(a.up);if(a.morphTargetDictionary!==void 0)g.morphTargetDictionary=Object.assign({},a.morphTargetDictionary);if(a.morphTargetInfluences!==void 0)g.morphTargetInfluences=a.morphTargetInfluences.slice();if(a.castShadow!==void 0)g.castShadow=a.castShadow;if(a.receiveShadow!==void 0)g.receiveShadow=a.receiveShadow;let k=a.shadow;if(k){let a=g.shadow;if(k.intensity!==void 0)a.intensity=k.intensity;if(k.bias!==void 0)a.bias=k.bias;if(k.normalBias!==void 0)a.normalBias=k.normalBias;if(k.radius!==void 0)a.radius=k.radius;if(k.blurSamples!==void 0)a.blurSamples=k.blurSamples;if(k.focus!==void 0)a.focus=k.focus;if(k.aspect!==void 0)a.aspect=k.aspect;if(k.mapSize!==void 0)a.mapSize.fromArray(k.mapSize);if(k.mapType!==void 0)a.mapType=k.mapType;if(k.camera!==void 0)a.camera=f.parseObject(k.camera)}if(a.visible!==void 0)g.visible=a.visible;if(a.frustumCulled!==void 0)g.frustumCulled=a.frustumCulled;if(a.renderOrder!==void 0)g.renderOrder=a.renderOrder;if(a.static!==void 0)g.static=a.static;if(a.userData!==void 0)g.userData=a.userData;if(a.layers!==void 0)g.layers.mask=a.layers;let l=a.children;if(l!==void 0){for(let a=0;a<l.length;++a)g.add(f.parseObject(l[a],b,c,d,e))}let m=a.animations;if(m!==void 0){for(let a=0;a<m.length;++a)g.animations.push(e[m[a]])}if(h==="LOD"){if(a.autoUpdate!==void 0)g.autoUpdate=a.autoUpdate;let b=a.levels;for(let a=0;a<b.length;++a){let d=b[a],c=g.getObjectByProperty("uuid",d.object);if(c!==void 0)g.addLevel(c,d.distance,d.hysteresis)}}return g}bindSkeletons(a,b){return Object.keys(b).length==0?void 0:(a.traverse(a=>{if(a.isSkinnedMesh===!0&&a.skeleton!==void 0){let c=b[a.skeleton];if(c===void 0)warn("ObjectLoader: No skeleton found with UUID:",a.skeleton);else a.bind(c,a.bindMatrix)}}),void 0)}bindLightTargets(a){a.traverse(b=>{if(b.isDirectionalLight||b.isSpotLight){let c=a.getObjectByProperty("uuid",b.target);b.target=c!==void 0?c:new Ck}})}},Xq=()=>{warn("Audio: this Audio has no playback control.")},Wq=class Audio extends Ck{constructor(a){super();this.type="Audio";this.listener=a;let c=a.context;this.context=c;let b=c.createGain();this.gain=b;b.connect(a.getInput());this.autoplay=!1;this.buffer=null;this.detune=0;this.loop=!1;this.loopStart=0;this.loopEnd=0;this.offset=0;this.duration=void 0;this.playbackRate=1;this.isPlaying=!1;this.hasPlaybackControl=!0;this.source=null;this.sourceType="empty";this._startedAt=0;this._progress=0;this._connected=!1;this.filters=[]}getOutput(){return this.gain}setNodeSource(a){let b=this;b.hasPlaybackControl=!1;b.sourceType="audioNode";b.source=a;b.connect();return b}setMediaElementSource(a){let b=this;b.hasPlaybackControl=!1;b.sourceType="mediaNode";b.source=b.context.createMediaElementSource(a);b.connect();return b}setMediaStreamSource(a){let b=this;b.hasPlaybackControl=!1;b.sourceType="mediaStreamNode";b.source=b.context.createMediaStreamSource(a);b.connect();return b}setBuffer(a){let b=this;b.buffer=a;b.sourceType="buffer";if(b.autoplay)b.play();return b}play(a=0){let b=this;if(b.isPlaying===!0){warn("Audio: Audio is already playing.");return}if(b.hasPlaybackControl===!1){Xq();return}let e=b.context,c=e.currentTime+a;b._startedAt=c;let d=e.createBufferSource();d.buffer=b.buffer;d.loop=b.loop;d.loopStart=b.loopStart;d.loopEnd=b.loopEnd;d.onended=b.onEnded.bind(b);d.start(c,b._progress+b.offset,b.duration);b.isPlaying=!0;b.source=d;b.setDetune(b.detune);b.setPlaybackRate(b.playbackRate);return b.connect()}pause(){let a=this;if(a.hasPlaybackControl===!1){Xq();return}if(a.isPlaying===!0){let b=Math.max(a.context.currentTime-a._startedAt,0);a._progress=a._progress+b*a.playbackRate;if(a.loop===!0)a._progress=a._progress%(a.duration||a.buffer.duration);a.source.stop();a.source.onended=null;a.isPlaying=!1}return a}stop(a=0){let b=this;if(b.hasPlaybackControl===!1){Xq();return}b._progress=0;let c=b.source;if(c!==null){c.stop(b.context.currentTime+a);c.onended=null}b.isPlaying=!1;return b}connect(){return Yq(this)}disconnect(){return Zq(this)}getFilters(){return this.filters}setFilters(a){let b=this,c=a||[];if(b._connected===!0){b.disconnect();b.filters=c.slice();b.connect()}else b.filters=c.slice();return b}setDetune(a){let b=this;b.detune=a;if(b.isPlaying===!0&&b.source.detune!==void 0)b.source.detune.setTargetAtTime(a,b.context.currentTime,.01);return b}getDetune(){return this.detune}getFilter(){return this.getFilters()[0]}setFilter(a){return this.setFilters(a?[a]:[])}setPlaybackRate(a){let b=this;if(b.hasPlaybackControl===!1){Xq();return}b.playbackRate=a;if(b.isPlaying===!0)b.source.playbackRate.setTargetAtTime(a,b.context.currentTime,.01);return b}getPlaybackRate(){return this.playbackRate}onEnded(){let a=this;a.isPlaying=!1;a._progress=0}getLoop(){let a=this;if(a.hasPlaybackControl===!1){Xq();return!1}return a.loop}setLoop(a){let b=this;if(b.hasPlaybackControl===!1){Xq();return}b.loop=a;if(b.isPlaying===!0)b.source.loop=a;return b}setLoopStart(a){this.loopStart=a;return this}setLoopEnd(a){this.loopEnd=a;return this}getVolume(){return this.gain.gain.value}setVolume(a){let b=this;b.gain.gain.setTargetAtTime(a,b.context.currentTime,.01);return b}clone(a){let d,b=this,c=b.constructor;return new ((d=b.listener,c))(d).copy(b,a)}},Yq=a=>{let b=a.filters,c=b.length;if(c>0){a.source.connect(b[0]);for(let a=1;a<c;++a)b[a-1].connect(b[a]);b[c-1].connect(a.getOutput())}else a.source.connect(a.getOutput());a._connected=!0;return a},Zq=a=>{if(a._connected===!1)return;let b=a.filters,c=b.length;if(c>0){a.source.disconnect(b[0]);for(let a=1;a<c;++a)b[a-1].disconnect(b[a]);b[c-1].disconnect(a.getOutput())}else a.source.disconnect(a.getOutput());a._connected=!1;return a},$q=class PositionalAudio extends Wq{constructor(a){super(a);let b=this.context.createPanner();this.panner=b;b.panningModel="HRTF";b.connect(this.gain)}connect(){let a=this;Yq(a);a.panner.connect(a.gain);return a}disconnect(){let a=this;Zq(a);a.panner.disconnect(a.gain);return a}getOutput(){return this.panner}getRefDistance(){return this.panner.refDistance}setRefDistance(a){this.panner.refDistance=a;return this}getRolloffFactor(){return this.panner.rolloffFactor}setRolloffFactor(a){this.panner.rolloffFactor=a;return this}getDistanceModel(){return this.panner.distanceModel}setDistanceModel(a){this.panner.distanceModel=a;return this}getMaxDistance(){return this.panner.maxDistance}setMaxDistance(a){this.panner.maxDistance=a;return this}setDirectionalCone(a,b,c){let d=this.panner;d.coneInnerAngle=a;d.coneOuterAngle=b;d.coneOuterGain=c;return this}updateMatrixWorld(a){Dk(this,a);let b=this;if(b.hasPlaybackControl===!0&&b.isPlaying===!1)return;b.matrixWorld.decompose(_q,ar,br);cr.set(0,0,1).applyQuaternion(ar);let e=b.panner;if(e.positionX){let a=b.context.currentTime+b.listener.timeDelta;e.positionX.linearRampToValueAtTime(_q.x,a);e.positionY.linearRampToValueAtTime(_q.y,a);e.positionZ.linearRampToValueAtTime(_q.z,a);e.orientationX.linearRampToValueAtTime(cr.x,a);e.orientationY.linearRampToValueAtTime(cr.y,a);e.orientationZ.linearRampToValueAtTime(cr.z,a)}else{e.setPosition(_q.x,_q.y,_q.z);e.setOrientation(cr.x,cr.y,cr.z)}}},dr=class AudioListener extends Ck{constructor(){super();this.type="AudioListener";let a=Qh();this.context=a;let b=a.createGain();this.gain=b;b.connect(a.destination);this.filter=null;this.timeDelta=0;this._timer=new qg}getInput(){return this.gain}removeFilter(){let a=this,b=a.filter;if(b!==null){let c=a.gain,d=a.context.destination;c.disconnect(b);b.disconnect(d);c.connect(d);a.filter=null}return a}getFilter(){return this.filter}setFilter(a){let b=this,c=b.gain,d=b.filter;if(d!==null){c.disconnect(d);d.disconnect(b.context.destination)}else c.disconnect(b.context.destination);b.filter=a;c.connect(a);a.connect(b.context.destination);return b}getMasterVolume(){return this.gain.gain.value}setMasterVolume(a){let b=this;b.gain.gain.setTargetAtTime(a,b.context.currentTime,.01);return b}updateMatrixWorld(a){Dk(this,a);let b=this,c=b._timer;c.update(void 0);let e=b.context.listener,d=c.getDelta();b.timeDelta=d;b.matrixWorld.decompose(er,fr,gr);hr.set(0,0,-1).applyQuaternion(fr);ir.set(0,1,0).applyQuaternion(fr);if(e.positionX){let a=b.context.currentTime+d;e.positionX.linearRampToValueAtTime(er.x,a);e.positionY.linearRampToValueAtTime(er.y,a);e.positionZ.linearRampToValueAtTime(er.z,a);e.forwardX.linearRampToValueAtTime(hr.x,a);e.forwardY.linearRampToValueAtTime(hr.y,a);e.forwardZ.linearRampToValueAtTime(hr.z,a);e.upX.linearRampToValueAtTime(ir.x,a);e.upY.linearRampToValueAtTime(ir.y,a);e.upZ.linearRampToValueAtTime(ir.z,a)}else{e.setPosition(er.x,er.y,er.z);e.setOrientation(hr.x,hr.y,hr.z,ir.x,ir.y,ir.z)}}},jr=class AudioAnalyser{constructor(a,b=2048){let c=this,d=a.context.createAnalyser();c.analyser=d;d.fftSize=b;c.data=new Uint8Array(d.frequencyBinCount);a.getOutput().connect(d)}getFrequencyData(){let a=this;a.analyser.getByteFrequencyData(a.data);return a.data}getAverageFrequency(){let a=0,b=this.getFrequencyData(),c=b.length|0;for(let d=0;d<c;++d)a=a+ +b[d];return a/+c}},or=class Raycaster{constructor(a,b,c=0,d){if(d===void 0)d=1/0;this.ray=new If(a,b);this.near=c;this.far=d;this.camera=null;this.layers=new pg;this.params={Mesh:{},Line:{threshold:1},LOD:{},Points:{threshold:1},Sprite:{}}}set(a,b){this.ray.set(a,b)}setFromCamera(a,b){if(b.isPerspectiveCamera){let d,f,g,j,c=this.ray.origin;(d=b.matrixWorld,c).setFromMatrixPosition(d);let e=this.ray.direction,i=(f=a.x,g=a.y,e).set(f,g,.5).unproject(b);(j=this.ray.origin,i).sub(j).normalize();this.camera=b}else if(b.isOrthographicCamera){let d,e,f,j,c=this.ray.origin;(d=a.x,e=a.y,f=b.projectionMatrix.elements[14],c).set(d,e,f).unproject(b);let i=this.ray.direction.set(0,0,-1);(j=b.matrixWorld,i).transformDirection(j);this.camera=b}else error("Raycaster: Unsupported camera type: "+b.type)}setFromXRController(a){let c,e,b=rr.identity();(c=a.matrixWorld,b).extractRotation(c);let d=this.ray.origin;(e=a.matrixWorld,d).setFromMatrixPosition(e);this.ray.direction.set(0,0,-1).applyMatrix4(rr);return this}intersectObject(a,b=!0,c=[]){qr(a,this,c,b);c.sort(pr);return c}intersectObjects(a,b=!0,c=[]){let d=this,e=a.length;for(let f=0;f<e;++f)qr(a[f],d,c,b);c.sort(pr);return c}},pr=function(a,b){return a.distance-b.distance},qr=(a,b,c,d)=>{let e=!0;if(a.layers.test(b.layers))if(a.raycast(b,c)===!1)e=!1;if(e&&d===!0){let d=a.children,e=d.length;for(let a=0;a<e;++a)qr(d[a],b,c,!0)}},sr=class RenderTarget extends og{constructor(a=1,b=1,c={}){super();let d=Object.assign({generateMipmaps:!1,internalFormat:null,minFilter:1006,depthBuffer:!0,stencilBuffer:!1,resolveColorBuffer:!0,resolveDepthBuffer:!0,resolveStencilBuffer:!0,storeMultisampledColorBuffer:!0,storeMultisampledDepthBuffer:!0,storeMultisampledStencilBuffer:!0,depthTexture:null,samples:0,count:1,depth:1,multiview:!1,useArrayDepthTexture:!1},c);this.isRenderTarget=!0;this.width=a;this.height=b;this.depth=d.depth;this.scissor=new xe(0,0,a,b);this.scissorTest=!1;this.viewport=new xe(0,0,a,b);this.textures=[];let f=this,g=a,h=b,i=d.depth,j=d.count,l=f.textures;for(let a=0;a<j;++a){let b=new Qi({width:g,height:h,depth:i});b.isRenderTargetTexture=!0;b.renderTarget=f;l[a]=b}this._setTextureOptions(d);this.depthBuffer=d.depthBuffer;this.stencilBuffer=d.stencilBuffer;this.resolveColorBuffer=d.resolveColorBuffer;this.resolveDepthBuffer=d.resolveDepthBuffer;this.resolveStencilBuffer=d.resolveStencilBuffer;this.storeMultisampledColorBuffer=d.storeMultisampledColorBuffer;this.storeMultisampledDepthBuffer=d.storeMultisampledDepthBuffer;this.storeMultisampledStencilBuffer=d.storeMultisampledStencilBuffer;this._depthTexture=null;this.depthTexture=d.depthTexture;this.samples=d.samples;this.multiview=d.multiview;this.useArrayDepthTexture=d.useArrayDepthTexture}_setTextureOptions(a={}){let c={minFilter:1006,generateMipmaps:!1,flipY:!1,internalFormat:null};if(a.mapping!==void 0)c.mapping=a.mapping;if(a.wrapS!==void 0)c.wrapS=a.wrapS;if(a.wrapT!==void 0)c.wrapT=a.wrapT;if(a.wrapR!==void 0)c.wrapR=a.wrapR;if(a.magFilter!==void 0)c.magFilter=a.magFilter;if(a.minFilter!==void 0)c.minFilter=a.minFilter;if(a.format!==void 0)c.format=a.format;if(a.type!==void 0)c.type=a.type;if(a.anisotropy!==void 0)c.anisotropy=a.anisotropy;if(a.colorSpace!==void 0)c.colorSpace=a.colorSpace;if(a.flipY!==void 0)c.flipY=a.flipY;if(a.generateMipmaps!==void 0)c.generateMipmaps=a.generateMipmaps;if(a.mipmapsAutoUpdate!==void 0)c.mipmapsAutoUpdate=a.mipmapsAutoUpdate;if(a.internalFormat!==void 0)c.internalFormat=a.internalFormat;let b=this;for(let a=0;a<b.textures.length;++a)b.textures[a].setValues(c)}setSize(a,b,c=1){let d=this;if(d.width!==a||d.height!==b||d.depth!==c){d.width=a;d.height=b;d.depth=c;let e=d.textures.length;for(let f=0;f<e;++f){let e=d.textures[f];e.image.width=a;e.image.height=b;e.image.depth=c;if(e.isData3DTexture!==!0)e.isArrayTexture=e.image.depth>1}d.dispose()}d.viewport.set(0,0,a,b);d.scissor.set(0,0,a,b)}clone(){let a=this;return new a.constructor().copy(a)}copy(a){let b=this;b.width=a.width;b.height=a.height;b.depth=a.depth;b.scissor.copy(a.scissor);b.scissorTest=a.scissorTest;b.viewport.copy(a.viewport);b.textures.length=0;let c=a.textures.length;for(let d=0;d<c;++d){let f=a.textures[d],c=f.clone();b.textures[d]=c;c.isRenderTargetTexture=!0;c.renderTarget=b;c.source=new Ki(Object.assign({},f.image))}b.depthBuffer=a.depthBuffer;b.stencilBuffer=a.stencilBuffer;b.resolveColorBuffer=a.resolveColorBuffer;b.resolveDepthBuffer=a.resolveDepthBuffer;b.resolveStencilBuffer=a.resolveStencilBuffer;b.storeMultisampledColorBuffer=a.storeMultisampledColorBuffer;b.storeMultisampledDepthBuffer=a.storeMultisampledDepthBuffer;b.storeMultisampledStencilBuffer=a.storeMultisampledStencilBuffer;if(a.depthTexture!==null){if(a.depthTexture.renderTarget===a){let c=a.depthTexture.clone();c.renderTarget=null;b.depthTexture=c}else b.depthTexture=a.depthTexture}else b.depthTexture=null;b.samples=a.samples;b.multiview=a.multiview;b.useArrayDepthTexture=a.useArrayDepthTexture;return this}dispose(){this.dispatchEvent({type:"dispose"})}},ur=class RenderTarget3D extends sr{constructor(a=1,b=1,c=1,d={}){super(a,b,d);this.isRenderTarget3D=!0;this.depth=c;for(let d=0;d<this.textures.length;++d){let e=new aj(null,a,b,c);e.isRenderTargetTexture=!0;e.renderTarget=this;this.textures[d]=e}this._setTextureOptions(d)}},vr=class ArrayCamera extends kq{constructor(a=[]){super();this.isArrayCamera=!0;this.isMultiViewCamera=!1;this.cameras=a;this.perCameraFrustumCulled=!1}},wr=class CubeCamera extends Ck{constructor(a,b,c){super();this.type="CubeCamera";this.renderTarget=c;this.coordinateSystem=null;this.activeMipmapLevel=0;for(let c=0;c<6;++c){let c=new kq(-90,1,a,b);c.layers=this.layers;this.add(c)}}updateCoordinateSystem(){let a=this,c=a.coordinateSystem,b=a.children.concat(),d=b.length;for(let c=0;c<d;++c)a.remove(b[c]);let e=b[0],f=b[1],g=b[2],h=b[3],i=b[4],j=b[5];if(c===2e3){e.up.set(0,1,0);e.lookAt(1,0,0);f.up.set(0,1,0);f.lookAt(-1,0,0);g.up.set(0,0,-1);g.lookAt(0,1,0);h.up.set(0,0,1);h.lookAt(0,-1,0);i.up.set(0,1,0);i.lookAt(0,0,1);j.up.set(0,1,0);j.lookAt(0,0,-1)}else if(c===2001){e.up.set(0,-1,0);e.lookAt(-1,0,0);f.up.set(0,-1,0);f.lookAt(1,0,0);g.up.set(0,0,1);g.lookAt(0,1,0);h.up.set(0,0,-1);h.lookAt(0,-1,0);i.up.set(0,-1,0);i.lookAt(0,0,1);j.up.set(0,-1,0);j.lookAt(0,0,-1)}else throw new Error("THREE.CubeCamera.updateCoordinateSystem(): Invalid coordinate system: "+c);for(let c=0;c<d;++c){let d=b[c];a.add(d);d.updateMatrixWorld()}}update(a,b){let c=this;if(c.parent===null)c.updateMatrixWorld();let g=c.renderTarget,h=c.activeMipmapLevel;if(c.coordinateSystem!==a.coordinateSystem){c.coordinateSystem=a.coordinateSystem;c.updateCoordinateSystem()}let i=c.children,j=i[0],k=i[1],l=i[2],m=i[3],n=i[4],o=i[5],d=a.getRenderTarget(),e=a.getActiveCubeFace(),f=a.getActiveMipmapLevel(),p=a.xr.enabled;a.xr.enabled=!1;let q=g.texture.mipmapsAutoUpdate;g.texture.mipmapsAutoUpdate=!1;let r=a.isWebGLRenderer===!0?a.state.buffers.depth.getReversed():a.reversedDepthBuffer;xr(a,g,h,r,b,j,0);xr(a,g,h,r,b,k,1);xr(a,g,h,r,b,l,2);xr(a,g,h,r,b,m,3);xr(a,g,h,r,b,n,4);g.texture.mipmapsAutoUpdate=q;xr(a,g,h,r,b,o,5);a.setRenderTarget(d,e,f);a.xr.enabled=p;g.texture.needsPMREMUpdate=!0}},xr=(a,b,c,d,e,f,g)=>{a.setRenderTarget(b,g,c);if(d&&a.autoClear===!1)a.clearDepth();a.render(e,f)},yr=class StereoCamera{constructor(){this.type="StereoCamera";this.aspect=1;this.eyeSep=.064;let a=new kq;a.layers.enable(1);a.matrixAutoUpdate=!1;this.cameraL=a;let b=new kq;b.layers.enable(2);b.matrixAutoUpdate=!1;this.cameraR=b;this._cache={focus:null,fov:null,aspect:null,near:null,far:null,zoom:null,eyeSep:null}}update(a){let f,i,d=this._cache,b=this.cameraL,c=this.cameraR;if(d.focus!==a.focus||d.fov!==a.fov||d.aspect!==a.aspect*this.aspect||d.near!==a.near||d.far!==a.far||d.zoom!==a.zoom||d.eyeSep!==this.eyeSep){let e=a.focus,f=a.fov,l=a.aspect*this.aspect,g=a.near,h=a.far,i=a.zoom,m=this.eyeSep;d.focus=e;d.fov=f;d.aspect=l;d.near=g;d.far=h;d.zoom=i;d.eyeSep=m;Br.copy(a.projectionMatrix);let n=m/2,o=n*g/e,p=g*Math.tan(N*f*.5)/i;Ar.elements[12]=-n;zr.elements[12]=n;let j=-p*l+o,k=p*l+o;Br.elements[0]=2*g/(k-j);Br.elements[8]=(k+j)/(k-j);b.projectionMatrix.copy(Br);j=-p*l-o;k=p*l-o;Br.elements[0]=2*g/(k-j);Br.elements[8]=(k+j)/(k-j);c.projectionMatrix.copy(Br)}let e=b.matrix;(f=a.matrixWorld,e).copy(f).multiply(Ar);b.matrixWorldNeedsUpdate=!0;let h=c.matrix;(i=a.matrixWorld,h).copy(i).multiply(zr);c.matrixWorldNeedsUpdate=!0}},Er=(a,b)=>{for(let c=0;c<a.length;c=c+1){let e=a[c];if(e.name===b||e.uuid===b)return e;let d=Er(e.children,b);if(d)return d}return null},Cr=class Composite{constructor(a,b,c){let d=c||Dr.parseTrackName(b);this._targetGroup=a;this._bindings=a.subscribe_(b,d)}getValue(a,b){this.bind();let c=this._bindings[this._targetGroup.nCachedObjects_];if(c!==void 0)c.getValue(a,b)}setValue(a,b){let d=this._bindings,c=d.length;for(let e=this._targetGroup.nCachedObjects_;e!==c;e=e+1)d[e].setValue(a,b)}bind(){let b=this._bindings,a=b.length;for(let c=this._targetGroup.nCachedObjects_;c!==a;c=c+1)b[c].bind()}unbind(){let b=this._bindings,a=b.length;for(let c=this._targetGroup.nCachedObjects_;c!==a;c=c+1)b[c].unbind()}},Dr=class PropertyBinding{constructor(a,b,c){let d=this;d.path=b;let e=c||Dr.parseTrackName(b);d.parsedPath=e;d.node=Dr.findNode(a,e.nodeName);d.rootNode=a;d.getValue=d._getValue_unbound;d.setValue=d._setValue_unbound}_getValue_unavailable(){}_setValue_unavailable(){}_getValue_direct(a,b){a[b]=this.targetObject[this.propertyName]}_getValue_array(a,b){let e=this.resolvedProperty,c=+b,d=e.length;for(let b=0;b!==d;b=b+1){a[c]=e[b];++c}}_getValue_arrayElement(a,b){a[b]=this.resolvedProperty[this.propertyIndex]}_getValue_toArray(a,b){this.resolvedProperty.toArray(a,b)}_setValue_direct(a,b){this.targetObject[this.propertyName]=a[b]}_setValue_direct_setNeedsUpdate(a,b){this.targetObject[this.propertyName]=a[b];this.targetObject.needsUpdate=!0}_setValue_direct_setMatrixWorldNeedsUpdate(a,b){this.targetObject[this.propertyName]=a[b];this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_array(a,b){Gr(this.resolvedProperty,a,b)}_setValue_array_setNeedsUpdate(a,b){Gr(this.resolvedProperty,a,b);this.targetObject.needsUpdate=!0}_setValue_array_setMatrixWorldNeedsUpdate(a,b){Gr(this.resolvedProperty,a,b);this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_arrayElement(a,b){this.resolvedProperty[this.propertyIndex]=a[b]}_setValue_arrayElement_setNeedsUpdate(a,b){this.resolvedProperty[this.propertyIndex]=a[b];this.targetObject.needsUpdate=!0}_setValue_arrayElement_setMatrixWorldNeedsUpdate(a,b){this.resolvedProperty[this.propertyIndex]=a[b];this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_fromArray(a,b){this.resolvedProperty.fromArray(a,b)}_setValue_fromArray_setNeedsUpdate(a,b){this.resolvedProperty.fromArray(a,b);this.targetObject.needsUpdate=!0}_setValue_fromArray_setMatrixWorldNeedsUpdate(a,b){this.resolvedProperty.fromArray(a,b);this.targetObject.matrixWorldNeedsUpdate=!0}_getValue_unbound(a,b){this.bind();this.getValue(a,b)}_setValue_unbound(a,b){this.bind();this.setValue(a,b)}bind(){let a=this,b=a.node,f=a.parsedPath,g=f.objectName,h=f.propertyName,c=f.propertyIndex;if(!b){b=Dr.findNode(a.rootNode,f.nodeName);a.node=b}a.getValue=a._getValue_unavailable;a.setValue=a._setValue_unavailable;if(!b){warn("PropertyBinding: No target node found for track: "+a.path+".");return}if(g){let c=f.objectIndex;if(g==="materials"){if(!b.material){error("PropertyBinding: Can not bind to material as node does not have a material.",a);return}if(!b.material.materials){error("PropertyBinding: Can not bind to material.materials as node.material does not have a materials array.",a);return}b=b.material.materials}else if(g==="bones"){if(!b.skeleton){error("PropertyBinding: Can not bind to bones as node does not have a skeleton.",a);return}b=b.skeleton.bones;for(let a=0;a<b.length;a=a+1)if(b[a].name===c){c=a;break}}else if(g==="map"){if("map" in b)b=b.map;else{if(!b.material){error("PropertyBinding: Can not bind to material as node does not have a material.",a);return}if(!b.material.map){error("PropertyBinding: Can not bind to material.map as node.material does not have a map.",a);return}b=b.material.map}}else{if(b[g]===void 0){error("PropertyBinding: Can not bind to objectName of node undefined.",a);return}b=b[g]}if(c!==void 0){if(b[c]===void 0){error("PropertyBinding: Trying to bind to objectIndex of objectName, but is undefined.",a,b);return}b=b[c]}}let i=b[h];if(i===void 0){error("PropertyBinding: Trying to update property for track: "+f.nodeName+"."+h+" but it wasn't found.",b);return}let d=0;a.targetObject=b;if(b.isMaterial===!0)d=1;else if(b.isObject3D===!0)d=2;let e=0;if(c!==void 0){if(h==="morphTargetInfluences"){if(!b.geometry){error("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.",a);return}if(!b.geometry.morphAttributes){error("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.morphAttributes.",a);return}if(b.morphTargetDictionary[c]!==void 0)c=b.morphTargetDictionary[c]}e=2;a.resolvedProperty=i;a.propertyIndex=c}else if(i.fromArray!==void 0&&i.toArray!==void 0){e=3;a.resolvedProperty=i}else if(Array.isArray(i)){e=1;a.resolvedProperty=i}else a.propertyName=h;a.getValue=a.GetterByBindingType[e];a.setValue=a.SetterByBindingTypeAndVersioning[e][d]}unbind(){let a=this;a.node=null;a.getValue=a._getValue_unbound;a.setValue=a._setValue_unbound}},Gr=(a,b,c)=>{let d=+c,e=a.length;for(let c=0;c!==e;c=c+1){a[c]=b[d];++d}},Hr=(a,c)=>{Object.defineProperty(c,"name",{value:a,configurable:!0});b(Mr,a,c)},Or=class PropertyMixer{constructor(a,b,c){this.binding=a;this.valueSize=c;this.buffer=null;this.cumulativeWeight=0;this.cumulativeWeightAdditive=0;this.useCount=0;this.referenceCount=0;this._cacheIndex=0;this._kind=0;if(b==="quaternion"){this._kind=1;this.buffer=new Float64Array(c*6|0)}else if(b==="string"||b==="bool"){this._kind=2;this.buffer=new Array(c*5|0)}else{this._kind=0;this.buffer=new Float64Array(c*5|0)}}accumulate(a,b){let g=this.buffer,c=this.valueSize,h=(a*c|0)+c|0,f=this.cumulativeWeight;if(f==0){for(let a=0;a!=c;a=a+1|0)g[h+a|0]=g[a];f=b}else{f=f+b;Pr(this._kind,g,h,0,b/f,c)}this.cumulativeWeight=f}accumulateAdditive(a){let d=this.buffer,b=this.valueSize;if(this.cumulativeWeightAdditive==0)Rr(this._kind,d,b);Qr(this._kind,d,b*4|0,0,a,b);this.cumulativeWeightAdditive=this.cumulativeWeightAdditive+a}apply(a){let b=this.valueSize,d=this.buffer,e=(a*b|0)+b|0,f=this.cumulativeWeight,g=this.cumulativeWeightAdditive,h=this.binding,i=this._kind;this.cumulativeWeight=0;this.cumulativeWeightAdditive=0;if(f<1)Pr(i,d,e,b*3|0,1-f,b);if(g>0)Qr(i,d,e,b*4|0,1,b);let j=b+b|0;for(let a=b;a!=j;a=a+1|0)if(d[a]!==d[a+b|0]){h.setValue(d,e);break}}saveOriginalState(){let b=this.binding,c=this.buffer,a=this.valueSize,d=a*3|0;b.getValue(c,d);for(let b=a;b!=d;b=b+1|0)c[b]=c[d+(b%a|0)|0];Rr(this._kind,c,a);this.cumulativeWeight=0;this.cumulativeWeightAdditive=0}restoreOriginalState(){let a=this.valueSize;this.binding.setValue(this.buffer,a*3|0)}},Pr=(a,b,c,d,e,f)=>{if(a==0){let g=1-e;for(let a=0;a!=f;a=a+1|0){let f=c+a|0;b[f]=b[f]*g+b[d+a|0]*e}}else if(a==1)Tr.slerpFlat(b,c,b,c,b,d,e);else Sr(b,c,d,e,f)},Qr=(a,b,c,d,e,f)=>{if(a==0){for(let a=0;a!=f;a=a+1|0){let f=c+a|0;b[f]=b[f]+b[d+a|0]*e}}else if(a==1){let a=f*5|0;Tr.multiplyQuaternionsFlat(b,a,b,c,b,d);Tr.slerpFlat(b,c,b,c,b,a,e)}else Sr(b,c,d,e,f)},Rr=(a,b,c)=>{let d=c*4|0;if(a==2){let a=c*3|0;for(let e=0;e<c;++e)b[d+e|0]=b[a+e|0]}else{let f=d+c|0;for(let a=d;a<f;++a)b[a]=0;if(a==1)b[d+3|0]=1}},Sr=(a,b,c,d,e)=>{if(d>=.5){for(let d=0;d!=e;d=d+1|0)a[b+d|0]=a[c+d|0]}},Wr=(a,b,c)=>{Object.defineProperty(a,b,{get:c,enumerable:!0,configurable:!0})},Ur=class AnimationAction{constructor(a,b,c=null,d){if(d===void 0)d=b.blendMode;this._mixer=a;this._clip=b;this._localRoot=c;this.blendMode=d;let g=b.tracks,e=g.length,f=[];f.length=e;let h={endingStart:2400,endingEnd:2400};for(let a=0;a!=e;a=a+1|0){let b=g[a].createInterpolant(null);f[a]=b;b.settings=h}this._interpolantSettings=h;this._interpolants=f;this._propertyBindings=[];this._cacheIndex=null;this._byClipCacheIndex=null;this._timeScaleInterpolant=null;this._restoreTimeScale=null;this._weightInterpolant=null;this.loop=2201;this._loopCount=-1;this._startTime=null;this.time=0;this.timeScale=1;this._effectiveTimeScale=1;this.weight=1;this._effectiveWeight=1;this.repetitions=1/0;this.paused=!1;this.enabled=!0;this.clampWhenFinished=!1;this.zeroSlopeAtStart=!0;this.zeroSlopeAtEnd=!0}play(){this._mixer._activateAction(this);return this}stop(){this._mixer._deactivateAction(this);return this.reset()}reset(){this.paused=!1;this.enabled=!0;this.time=0;this._loopCount=-1;this._startTime=null;return this.stopFading().stopWarping()}isRunning(){if(!(this.enabled&&!this.paused&&this.timeScale!=0&&this._startTime===null))return!1;return this._mixer._isActiveAction(this)}isScheduled(){return this._mixer._isActiveAction(this)}startAt(a){this._startTime=a;return this}setLoop(a,b){this.loop=a;this.repetitions=b;return this}setEffectiveWeight(a){this.weight=a;this._effectiveWeight=this.enabled?a:0;return this.stopFading()}getEffectiveWeight(){return this._effectiveWeight}fadeIn(a){return this._scheduleFading(a,0,1)}fadeOut(a){return this._scheduleFading(a,1,0)}crossFadeFrom(a,b,c=!1){a.fadeOut(b);this.fadeIn(b);if(c===!0){let e=this._clip.duration,f=a._clip.duration,c=f/e,d=e/f;a._restoreTimeScale=a.timeScale;this._restoreTimeScale=this.timeScale;a.warp(1,c,b);this.warp(d,1,b)}return this}crossFadeTo(a,b,c=!1){return a.crossFadeFrom(this,b,c)}stopFading(){let a=this._weightInterpolant;if(a!==null){this._weightInterpolant=null;this._mixer._takeBackControlInterpolant(a)}return this}setEffectiveTimeScale(a){this.timeScale=a;this._effectiveTimeScale=this.paused?0:a;return this.stopWarping()}getEffectiveTimeScale(){return this._effectiveTimeScale}setDuration(a){this.timeScale=this._clip.duration/a;return this.stopWarping()}syncWith(a){this.time=a.time;this.timeScale=a.timeScale;return this.stopWarping()}halt(a){return this.warp(this._effectiveTimeScale,0,a)}warp(a,b,c){let e=this._mixer,f=e.time,g=this.timeScale,d=this._timeScaleInterpolant;if(d===null){d=e._lendControlInterpolant();this._timeScaleInterpolant=d}let h=d.parameterPositions,i=d.sampleValues;h[0]=f;h[1]=f+c;i[0]=a/g;i[1]=b/g;return this}stopWarping(){let a=this._timeScaleInterpolant;if(a!==null){this._timeScaleInterpolant=null;this._mixer._takeBackControlInterpolant(a)}this._restoreTimeScale=null;return this}getMixer(){return this._mixer}getClip(){return this._clip}getRoot(){return this._localRoot||this._mixer._root}_update(a,b,c,d){if(!this.enabled){this._updateWeight(a);return}let g=this._startTime;if(g!==null){let d=(a-g)*c;if(d<0||c==0)b=0;else{this._startTime=null;b=c*d}}b=b*this._updateTimeScale(a);let e=this._updateTime(b),f=this._updateWeight(a);if(f>0){let b=this._interpolants,c=this._propertyBindings,a=b.length;if(this.blendMode===2501){for(let d=0;d!=a;d=d+1|0){b[d].evaluate(e);c[d].accumulateAdditive(f)}}else{for(let g=0;g!=a;g=g+1|0){b[g].evaluate(e);c[g].accumulate(d,f)}}}}_updateWeight(a){let b=0;if(this.enabled){b=this.weight;let c=this._weightInterpolant;if(c!==null){let d=c.evaluate(a)[0];b=b*d;if(a>c.parameterPositions[1]){this.stopFading();if(d==0)this.enabled=!1}}}this._effectiveWeight=b;return b}_updateTimeScale(a){let b=0;if(!this.paused){b=this.timeScale;let c=this._timeScaleInterpolant;if(c!==null){b=b*c.evaluate(a)[0];if(a>c.parameterPositions[1]){if(b==0)this.paused=!0;else{if(this._restoreTimeScale!==null)b=this._restoreTimeScale;this.timeScale=b}this.stopWarping()}}}this._effectiveTimeScale=b;return b}_updateTime(a){let b=this._clip.duration,f=this.loop,c=this.time+a,d=this._loopCount,e=f===2202;if(a==0)return d==-1?c:e&&Xr(d)?b-c:c;if(f===2200){if(d==-1){this._loopCount=0;this._setEndings(!0,!0,!1)}if(c>=b)c=b;else if(c<0)c=0;else{this.time=c;return c}if(this.clampWhenFinished)this.paused=!0;else this.enabled=!1;this.time=c;let e=a<0?-1:1;this._mixer.dispatchEvent({type:"finished",action:this,direction:e})}else{if(d==-1)if(a>=0){d=0;this._setEndings(!0,this.repetitions===0,e)}else this._setEndings(this.repetitions===0,!0,e);if(c>=b||c<0){let f=Math.floor(c/b);c=c-b*f;d=d+Math.abs(f);let g=this.repetitions-d;if(g<=0){if(this.clampWhenFinished)this.paused=!0;else this.enabled=!1;let d=-1;if(a>0){c=b;d=1}else c=0;this.time=c;this._mixer.dispatchEvent({type:"finished",action:this,direction:d})}else{if(g==1){let b=a<0;this._setEndings(b,!b,e)}else this._setEndings(!1,!1,e);this._loopCount=d;this.time=c;this._mixer.dispatchEvent({type:"loop",action:this,loopDelta:f})}}else{this._loopCount=d;this.time=c}if(e&&Xr(d))return b-c}return c}_setEndings(a,b,c){let d=this._interpolantSettings;if(c){d.endingStart=2401;d.endingEnd=2401}else{d.endingStart=a?this.zeroSlopeAtStart?2401:2400:2402;d.endingEnd=b?this.zeroSlopeAtEnd?2401:2400:2402}}_scheduleFading(a,b,c){let e=this._mixer,f=e.time,d=this._weightInterpolant;if(d===null){d=e._lendControlInterpolant();this._weightInterpolant=d}let g=d.parameterPositions,h=d.sampleValues;g[0]=f;h[0]=b;g[1]=f+a;h[1]=c;return this}},Xr=a=>(a&1)==1,Vr=class AnimationMixer extends og{constructor(a){super();this._root=null;this._actions=null;this._nActiveActions=0;this._actionsByClip=null;this._bindings=[];this._nActiveBindings=0;this._bindingsByRootAndName=null;this._controlInterpolants=null;this._nActiveControlInterpolants=0;this.stats=null;this._accuIndex=0;this.time=0;this.timeScale=0;this._root=a;this._initMemoryManager();this._accuIndex=0;this.time=0;this.timeScale=1;if(typeof __THREE_DEVTOOLS__!="undefined")__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}_bindAction(a,b){let e=a._localRoot||this._root,f=a._clip.tracks,c=f.length,g=a._propertyBindings,h=a._interpolants,i=e.uuid,j=this._bindingsByRootAndName,d=j[i];if(d===void 0){d={};j[i]=d}for(let a=0;a!=c;a=a+1|0){let j=f[a],k=j.name,l=d[k],c;if(l!==void 0){c=l;c.referenceCount=c.referenceCount+1|0;if(a<g.length)g[a]=c;else g.push(c)}else{if(a<g.length)continue;let d=null;if(b!=null)d=b._propertyBindings[a].binding.parsedPath;c=new Or(Zr.create(e,k,d),j.ValueTypeName,j.getValueSize());c.referenceCount=c.referenceCount+1|0;this._addInactiveBinding(c,i,k);g.push(c)}h[a].resultBuffer=c.buffer}}_activateAction(a){if(!this._isActiveAction(a)){if(a._cacheIndex===null){let b=(a._localRoot||this._root).uuid,c=a._clip.uuid,d=this._actionsByClip[c];this._bindAction(a,d&&d.knownActions[0]);this._addInactiveAction(a,c,b)}let b=a._propertyBindings,c=b.length;for(let a=0;a!=c;a=a+1|0){let c=b[a],d=c.useCount;c.useCount=d+1|0;if(d==0){this._lendBinding(c);c.saveOriginalState()}}this._lendAction(a)}}_deactivateAction(a){if(this._isActiveAction(a)){let b=a._propertyBindings,c=b.length;for(let a=0;a!=c;a=a+1|0){let c=b[a];c.useCount=c.useCount-1|0;if(c.useCount==0){c.restoreOriginalState();this._takeBackBinding(c)}}this._takeBackAction(a)}}_initMemoryManager(){this._actions=[];this._nActiveActions=0;this._actionsByClip={};this._bindings=[];this._nActiveBindings=0;this._bindingsByRootAndName={};this._controlInterpolants=[];this._nActiveControlInterpolants=0;let a=this,b={};Wr(b,"total",()=>a._actions.length);Wr(b,"inUse",()=>a._nActiveActions);let c={};Wr(c,"total",()=>a._bindings.length);Wr(c,"inUse",()=>a._nActiveBindings);let d={};Wr(d,"total",()=>a._controlInterpolants.length);Wr(d,"inUse",()=>a._nActiveControlInterpolants);this.stats={actions:b,bindings:c,controlInterpolants:d}}_isActiveAction(a){let b=a._cacheIndex;return b!==null&&b<this._nActiveActions}_addInactiveAction(a,b,c){let e=this._actions,f=this._actionsByClip,d=f[b];if(d===void 0){d={knownActions:[a],actionByRoot:{}};a._byClipCacheIndex=0;f[b]=d}else{let b=d.knownActions;a._byClipCacheIndex=b.length;b.push(a)}a._cacheIndex=e.length;e.push(a);d.actionByRoot[c]=a}_removeInactiveAction(a){let b=this._actions,c=b[b.length-1],d=a._cacheIndex;c._cacheIndex=d;b[d]=c;b.pop();a._cacheIndex=null;let e=a._clip.uuid,f=this._actionsByClip,g=f[e],h=g.knownActions,i=h[h.length-1],j=a._byClipCacheIndex;i._byClipCacheIndex=j;h[j]=i;h.pop();a._byClipCacheIndex=null;delete g.actionByRoot[(a._localRoot||this._root).uuid];if(h.length===0)delete f[e];this._removeInactiveBindingsForAction(a)}_removeInactiveBindingsForAction(a){let b=a._propertyBindings,c=b.length;for(let a=0;a!=c;a=a+1|0){let c=b[a];c.referenceCount=c.referenceCount-1|0;if(c.referenceCount==0)this._removeInactiveBinding(c)}}_lendAction(a){let b=this._actions,c=a._cacheIndex,d=this._nActiveActions;this._nActiveActions=d+1|0;let e=b[d];a._cacheIndex=d;b[d]=a;e._cacheIndex=c;b[c]=e}_takeBackAction(a){let b=this._actions,c=a._cacheIndex,d=this._nActiveActions-1|0;this._nActiveActions=d;let e=b[d];a._cacheIndex=d;b[d]=a;e._cacheIndex=c;b[c]=e}_addInactiveBinding(a,b,c){let e=this._bindingsByRootAndName,f=this._bindings,d=e[b];if(d===void 0){d={};e[b]=d}d[c]=a;a._cacheIndex=f.length;f.push(a)}_removeInactiveBinding(a){let b=this._bindings,c=a.binding,d=c.rootNode.uuid,e=c.path,f=this._bindingsByRootAndName,g=f[d],h=b[b.length-1],i=a._cacheIndex;h._cacheIndex=i;b[i]=h;b.pop();delete g[e];if(Object.keys(g).length===0)delete f[d]}_lendBinding(a){let b=this._bindings,c=a._cacheIndex,d=this._nActiveBindings;this._nActiveBindings=d+1|0;let e=b[d];a._cacheIndex=d;b[d]=a;e._cacheIndex=c;b[c]=e}_takeBackBinding(a){let b=this._bindings,c=a._cacheIndex,d=this._nActiveBindings-1|0;this._nActiveBindings=d;let e=b[d];a._cacheIndex=d;b[d]=a;e._cacheIndex=c;b[c]=e}_lendControlInterpolant(){let b=this._controlInterpolants,c=this._nActiveControlInterpolants;this._nActiveControlInterpolants=c+1|0;let a=b[c];if(a===void 0){a=new hf(new Float32Array(2),new Float32Array(2),1,Yr);a.__cacheIndex=c;b[c]=a}return a}_takeBackControlInterpolant(a){let b=this._controlInterpolants,c=a.__cacheIndex,d=this._nActiveControlInterpolants-1|0;this._nActiveControlInterpolants=d;let e=b[d];a.__cacheIndex=d;b[d]=a;e.__cacheIndex=c;b[c]=e}clipAction(a,b,c){let g=b||this._root,h=g.uuid,d=typeof a=="string"?wi(g,a):a,i=d!==null?d.uuid:a,j=this._actionsByClip[i],e=null;if(c===void 0)c=d!==null?d.blendMode:2500;if(j!==void 0){let a=j.actionByRoot[h];if(a!==void 0&&a.blendMode===c)return a;e=j.knownActions[0];if(d===null)d=e._clip}if(d===null)return null;let f=new Ur(this,d,b,c);this._bindAction(f,e);this._addInactiveAction(f,i,h);return f}existingAction(a,b){let c=b||this._root,d=c.uuid,e=typeof a=="string"?wi(c,a):a,f=e?e.uuid:a,h=this._actionsByClip[f];if(h!==void 0)return h.actionByRoot[d]||null;return null}stopAllAction(){let a=this._actions,b=this._nActiveActions;for(let c=b-1|0;c>=0;--c)a[c].stop();return this}update(a){a=a*this.timeScale;let c=this._actions,d=this._nActiveActions,e=this.time+a;this.time=e;let b=Math.sign(a),f=this._accuIndex^1;this._accuIndex=f;for(let g=0;g!=d;g=g+1|0)c[g]._update(e,a,b,f);let g=this._bindings,h=this._nActiveBindings;for(let a=0;a!=h;a=a+1|0)g[a].apply(f);return this}setTime(a){this.time=0;let b=this._actions;for(let a=0;a<b.length;a=a+1|0)b[a].time=0;return this.update(a)}getRoot(){return this._root}uncacheClip(a){let b=this._actions,c=a.uuid,d=this._actionsByClip,e=d[c];if(e!==void 0){let f=e.knownActions,a=f.length;for(let c=0;c!=a;c=c+1|0){let a=f[c];this._deactivateAction(a);let d=a._cacheIndex,e=b[b.length-1];a._cacheIndex=null;a._byClipCacheIndex=null;e._cacheIndex=d;b[d]=e;b.pop();this._removeInactiveBindingsForAction(a)}delete d[c]}}uncacheRoot(a){let b=a.uuid,c=this._actionsByClip;for(let a in c){let d=c[a].actionByRoot[b];if(d!==void 0){this._deactivateAction(d);this._removeInactiveAction(d)}}let d=this._bindingsByRootAndName[b];if(d!==void 0)for(let a in d){let b=d[a];b.restoreOriginalState();this._removeInactiveBinding(b)}}uncacheAction(a,b){let c=this.existingAction(a,b);if(c){this._deactivateAction(c);this._removeInactiveAction(c)}}},_r=(a,b,c)=>{Object.defineProperty(a,b,{get:c,enumerable:!0,configurable:!0})},as=(a,b,c)=>new Dr(a,b,c),$r=class AnimationObjectGroup{constructor(...a){let b=this;b.isAnimationObjectGroup=!0;b.uuid=o();b._objects=a;b.nCachedObjects_=0;let f={};b._indicesByUUID=f;let d=a.length;for(let b=0;b!=d;b=b+1|0)f[a[b].uuid]=b;b._paths=[];b._parsedPaths=[];b._bindings=[];b._bindingsIndicesByPath={};let g={};_r(g,"total",()=>b._objects.length);_r(g,"inUse",function(){return this.total-b.nCachedObjects_});let h={objects:g};_r(h,"bindingsPerObject",()=>b._bindings.length);b.stats=h}add(...a){let b=this,i=b._objects,j=b._indicesByUUID,k=b._paths,l=b._parsedPaths,m=b._bindings,d=m.length,e,f=i.length,g=b.nCachedObjects_,h=a.length;for(let b=0;b!=h;b=b+1|0){let h=a[b],n=h.uuid,c=j[n];if(c===void 0){c=f;f=f+1|0;j[n]=c;i.push(h);for(let a=0;a!=d;a=a+1|0)m[a].push(as(h,k[a],l[a]))}else if(c<g){e=i[c];g=g-1|0;let a=g,b=i[a];j[b.uuid]=c;i[c]=b;j[n]=a;i[a]=h;for(let b=0;b!=d;b=b+1|0){let e=m[b],f=e[a],d=e[c];e[c]=f;if(d===void 0)d=as(h,k[b],l[b]);e[a]=d}}else if(i[c]!==e)error("AnimationObjectGroup: Different objects with the same UUID detected. Clean the caches or recreate your infrastructure when reloading scenes.")}b.nCachedObjects_=g}remove(...a){let b=this,g=b._objects,h=b._indicesByUUID,i=b._bindings,d=i.length,e=b.nCachedObjects_,f=a.length;for(let b=0;b!=f;b=b+1|0){let c=a[b],f=c.uuid,j=h[f];if(j!==void 0&&j>=e){let a=e;e=e+1|0;let b=g[a];h[b.uuid]=j;g[j]=b;h[f]=a;g[a]=c;for(let b=0;b!=d;b=b+1|0){let c=i[b],d=c[a],e=c[j];c[j]=d;c[a]=e}}}b.nCachedObjects_=e}uncache(...a){let b=this,h=b._objects,i=b._indicesByUUID,j=b._bindings,d=j.length,e=b.nCachedObjects_,f=h.length,g=a.length;for(let b=0;b!=g;b=b+1|0){let c=a[b].uuid,g=i[c];if(g!==void 0){delete i[c];if(g<e){e=e-1|0;let a=e,b=h[a];f=f-1|0;let c=f,k=h[c];if(g!==a)i[b.uuid]=g;h[g]=b;if(a!=c)i[k.uuid]=a;h[a]=k;h.pop();for(let b=0;b!=d;b=b+1|0){let d=j[b],e=d[a],f=d[c];d[g]=e;d[a]=f;d.pop()}}else{f=f-1|0;let a=f,b=h[a];if(g!==a)i[b.uuid]=g;h[g]=b;h.pop();for(let b=0;b!=d;b=b+1|0){let c=j[b];c[g]=c[a];c.pop()}}}}b.nCachedObjects_=e}subscribe_(a,b){let c=this,h=c._bindingsIndicesByPath,d=h[a],i=c._bindings;if(d!==void 0)return i[d];let j=c._paths,k=c._parsedPaths,l=c._objects,e=l.length,f=c.nCachedObjects_,g=[];g.length=e;d=i.length;h[a]=d;j.push(a);k.push(b);i.push(g);for(let c=f;c!=e;c=c+1|0)g[c]=as(l[c],a,b);return g}unsubscribe_(a){let b=this,c=b._bindingsIndicesByPath,d=c[a];if(d!==void 0){let e=b._paths,f=b._parsedPaths,g=b._bindings,a=g.length-1,h=g[a];c[e[a]]=d;g[d]=h;g.pop();f[d]=f[a];f.pop();e[d]=e[a];e.pop()}}},bs=class DepthTexture extends Qi{constructor(a,b,c=1014,d,e,f,g=1003,h=1003,i,j=1026,k=1){let l=j;if(l!==1026&&l!==1027)throw new Error("THREE.DepthTexture: format must be either THREE.DepthFormat or THREE.DepthStencilFormat");super({width:a,height:b,depth:k},d,e,f,g,h,j,c,i);this.isDepthTexture=!0;this.flipY=!1;this.generateMipmaps=!1;this.compareFunction=null}copy(a){let b=this;es.copy.call(this,a);this.source=new Ki(Object.assign({},a.image));b.compareFunction=a.compareFunction;return this}toJSON(a){let b=this,c=es.toJSON.call(this,a);c.compareFunction=b.compareFunction;return c}},cs=class CubeDepthTexture extends bs{constructor(a,b=1014,c=301,d,e,f=1003,g=1003,h,i=1026){super(a,a,b,c,d,e,f,g,h,i);this.image=(a=>{let b={width:a,height:a,depth:1};return[b,b,b,b,b,b]})(a);this.isCubeDepthTexture=!0;this.isCubeTexture=!0}},fs=class VideoTexture extends Qi{constructor(a,b,c,d,e=1006,f=1006,g,h,i){super(a,b,c,d,e,f,g,h,i);this.isVideoTexture=!0;this.generateMipmaps=!1;this._requestVideoFrameCallbackId=0;let j;{let b=this,d;d=()=>{b.needsUpdate=!0;b._requestVideoFrameCallbackId=a.requestVideoFrameCallback(d)};j=d}let k=j;if("requestVideoFrameCallback" in a)this._requestVideoFrameCallbackId=a.requestVideoFrameCallback(k)}clone(){let a=this;return new a.constructor(a.image).copy(a)}update(){let a=this,c=a.image;if("requestVideoFrameCallback" in c==!1&&c.readyState>=c.HAVE_CURRENT_DATA)a.needsUpdate=!0}dispose(){let a=this;if(a._requestVideoFrameCallbackId!==0){this.source.data.cancelVideoFrameCallback(a._requestVideoFrameCallbackId);a._requestVideoFrameCallbackId=0}js.dispose.call(this)}},gs=class VideoFrameTexture extends fs{constructor(a,b,c,d,e,f,g,h){super({},a,b,c,d,e,f,g,h);this.isVideoFrameTexture=!0}update(){}clone(){let a=this;return new a.constructor().copy(a)}setFrame(a){let b=this;b.image=a;b.needsUpdate=!0}},is=a=>{if(a)return a.parentNode;return null},hs=class HTMLTexture extends Qi{constructor(a,b,c,d,e,f,g,h,i){super(a,b,c,d,e,f,g,h,i);let j=this;j.isHTMLTexture=!0;this.generateMipmaps=!1;j.needsUpdate=!0;let k=is(a);if(k!==null&&"requestPaint" in k){k.onpaint=()=>{j.needsUpdate=!0};k.requestPaint()}}dispose(){let b=is(this.image);if(b!==null&&"onpaint" in b)b.onpaint=null;js.dispose.call(this)}},ks=class Controls extends og{constructor(a,b=null){super();this.object=null;this.domElement=null;this.enabled=!1;this.state=0;this.keys=null;this.mouseButtons=null;this.touches=null;this.object=a;this.domElement=b;this.enabled=!0;this.state=-1;this.keys={};this.mouseButtons={LEFT:null,MIDDLE:null,RIGHT:null};this.touches={ONE:null,TWO:null}}connect(a){if(this.domElement!==null)this.disconnect();this.domElement=a}disconnect(){}dispose(){}update(){}},ls=class TextureUtils{},ms=(a,b,c)=>{let d=a.image,e=d&&d.width?d.width/d.height:1;if(e>b!=c){a.repeat.x=1;a.repeat.y=e/b;a.offset.x=0;a.offset.y=(1-a.repeat.y)/2}else{a.repeat.x=b/e;a.repeat.y=1;a.offset.x=(1-a.repeat.x)/2;a.offset.y=0}return a},ns=function(a,b){return ms(a,b,!1)},os=function(a,b){return ms(a,b,!0)},ps=function(a){a.repeat.x=1;a.repeat.y=1;a.offset.x=0;a.offset.y=0;return a},qs=(a,b,c,d,e)=>Math.floor((a+(c-1))/c)*Math.floor((b+(d-1))/d)*e,rs=function(a,b,c,d){let e=c,h=typeof d!="number"?0:d==1009?9:d==1010?9:d==1012?17:d==1011?17:d==1016?17:d==1017?20:d==1018?20:d==1014?33:d==1013?33:d==1015?33:d==35902?35:d==35899?35:0;if(h==0)throw new Error("THREE.TextureUtils: Unknown texture type "+d+".");let f=+(h>>3),g=+(h&7);if(typeof c!="number")e=0;if(e==1021)return a*b;let i=e,j=i==1028?1:i==1029?1:i==1030?2:i==1031?2:i==1022?3:i==1023?4:i==1033?4:0;if(j!=0)return a*b*+j/g*f;if(e>=33776&&e<=33779)return qs(a,b,4,4,e<=33777?8:16);if(e==35841||e==35843)return Math.max(a,16)*Math.max(b,8)/4;if(e==35840||e==35842)return Math.max(a,8)*Math.max(b,8)/2;if(e==36196||e==37492||e==37488||e==37489)return qs(a,b,4,4,8);if(e==37496||e==37490||e==37491)return qs(a,b,4,4,16);if(e>=37808&&e<=37821)return qs(a,b,+ss[e-37808],+ts[e-37808],16);let k=e==36492||e==36494||e==36495;if(k||e>=36283&&e<=36286)return Math.ceil(a/4)*Math.ceil(b/4)*(k||e>=36285?16:8);throw new Error("Unable to determine texture byte length for "+c+" format.")},Cs=(a,b)=>{let c=new mj;c.setAttribute("position",a);if(b!==null)c.setAttribute("color",b);return c},Ds=()=>new _j({vertexColors:!0,toneMapped:!1}),Es=a=>new _j({color:a,toneMapped:!1}),Fs=a=>{a.geometry.dispose();a.material.dispose()},Gs=(a,b,c,d)=>{for(let e=b;e<c;e=e+3|0){a[e]=d.r;a[e+1]=d.g;a[e+2|0]=d.b}},Hs=()=>{let a=new Uint16Array(24);for(let b=0;b<4;++b){let c=b+1&3;a[2*b]=b;a[2*b+1]=c;a[8+2*b]=b+4;a[9+2*b]=c+4;a[16+2*b]=b;a[17+2*b]=b+4}return new Kg(a,1,void 0)},Is=(a,b,c,d,e,f,g)=>{for(let h=0;h<8;++h){a[3*h]=(h+1&2)!=0?b:e;a[3*h+1]=(h&2)!=0?c:f;a[3*h+2]=h>=4?d:g}},Js=(a,b,c)=>{Os.set(c,void 0,void 0);for(let c=b;c<b+6;c=c+3){a[c]=Os.r;a[c+1]=Os.g;a[c+2]=Os.b}},us=class AxesHelper extends Hm{constructor(a=1){let b;{let e=+a;b=Cs(new Tg([0,0,0,e,0,0,0,0,0,0,e,0,0,0,0,0,0,e],3,void 0),new Tg([1,0,0,1,.6,0,0,1,0,.6,1,0,0,0,1,0,.6,1],3,void 0))}super(b,Ds());this.type="AxesHelper"}setColors(a,b,c){let d=this.geometry.attributes.color,e=d.array;Os.r=1;Os.g=1;Os.b=1;Js(e,0,a);Js(e,6,b);Js(e,12,c);d.needsUpdate=!0;return this}dispose(){super.dispose();Fs(this)}},vs=class GridHelper extends Hm{constructor(a=10,b=10,c=4473924,d=8947848){let e;{let m=+a,n=+b,f=new bg(c,void 0,void 0),g=new bg(d,void 0,void 0),s=n/2,t=m/n,u=m/2,h=Mo(n)*12|0,i=new Float32Array(h),j=new Float32Array(h),k=0,l=-u;for(let a=0;a<=n;++a){i[k]=-u;i[k+2|0]=l;i[k+3|0]=u;i[k+5|0]=l;i[k+6|0]=l;i[k+8|0]=-u;i[k+9|0]=l;i[k+11|0]=u;Gs(j,k,k+12|0,a==s?f:g);k=k+12|0;l=l+t}e=Cs(Lo(i,3),Lo(j,3))}super(e,Ds());this.type="GridHelper"}dispose(){super.dispose();Fs(this)}},ws=class PolarGridHelper extends Hm{constructor(a=10,b=16,c=8,d=64,e=4473924,f=8947848){let g;{let n=+a,o=+b,p=+c,q=+d,h=new bg(e,void 0,void 0),i=new bg(f,void 0,void 0),j=((o>1?No(o):0)+No(p)*No(q))*6|0,k=new Float32Array(j),l=new Float32Array(j),m=0;if(o>1){for(let a=0;a<o;++a){let b=a/o*6.283185307179586;k[m+3|0]=Math.sin(b)*n;k[m+5|0]=Math.cos(b)*n;Gs(l,m,m+6|0,(a&1)!=0?h:i);m=m+6|0}}for(let a=0;a<p;++a){let b=(a&1)!=0?h:i,c=n-n/p*a;for(let a=0;a<q;++a){let d=a/q*6.283185307179586;k[m]=Math.sin(d)*c;k[m+2|0]=Math.cos(d)*c;d=(a+1)/q*6.283185307179586;k[m+3|0]=Math.sin(d)*c;k[m+5|0]=Math.cos(d)*c;Gs(l,m,m+6|0,b);m=m+6|0}}g=Cs(Lo(k,3),Lo(l,3))}super(g,Ds());this.type="PolarGridHelper"}dispose(){super.dispose();Fs(this)}},xs=class BoxHelper extends Hm{constructor(a,b=16776960){let e=new Float32Array(24),d=new mj;d.setIndex(Hs());d.setAttribute("position",new Kg(e,3,void 0));super(d,Es(b));let c=this;c.object=a;c.type="BoxHelper";c.matrixAutoUpdate=!1;c.update()}update(){let a=this;if(a.object!==void 0)Ps.setFromObject(a.object,!1);if(Ps.isEmpty())return;let b=Ps.min,c=Ps.max,d=a.geometry.attributes.position;Is(d.array,b.x,b.y,b.z,c.x,c.y,c.z);d.needsUpdate=!0;a.geometry.computeBoundingSphere()}setFromObject(a){let b=this;b.object=a;b.update();return this}dispose(){super.dispose();Fs(this)}},ys=class Box3Helper extends Hm{constructor(a,b=16776960){let d;{let a=new Float32Array(24),b=new mj;b.setIndex(Hs());Is(a,-1,-1,-1,1,1,1);b.setAttribute("position",Lo(a,3));d=b}super(d,Es(b));let c=this;c.box=a;c.type="Box3Helper";c.geometry.computeBoundingSphere()}updateMatrixWorld(a){let b=this,c=b.box;if(c.isEmpty())return;c.getCenter(b.position);c.getSize(b.scale);b.scale.multiplyScalar(.5);super.updateMatrixWorld(a)}dispose(){super.dispose();Fs(this)}},Ks=a=>{let b=Cs(new Tg(a,3,void 0),null);b.computeBoundingSphere();return b},zs=class PlaneHelper extends vm{constructor(a,b=1,c=16776960){super(Ks([1,-1,0,-1,1,0,-1,-1,0,1,1,0,-1,1,0,-1,-1,0,1,-1,0,1,1,0]),Es(c));let d=this;d.type="PlaneHelper";d.plane=a;d.size=b;let e=Ks([1,1,0,-1,1,0,-1,-1,0,1,1,0,-1,-1,0,1,-1,0]);d.add(new bl(e,new ek({color:c,opacity:.2,transparent:!0,depthWrite:!1,toneMapped:!1})))}updateMatrixWorld(a){let b=this;b.position.set(0,0,0);b.scale.set(.5*+b.size,.5*+b.size,1);b.lookAt(b.plane.normal);b.translateZ(-(+b.plane.constant));super.updateMatrixWorld(a)}dispose(){super.dispose();let a=this;Fs(a);Fs(a.children[0])}},Ls=(a,b)=>{if(a.isBone===!0)b.push(a);for(let c=0;c<a.children.length;++c)Ls(a.children[c],b)},Ms=a=>!!(a.parent&&a.parent.isBone),Ns=(a,b,c)=>{let d=Qs.elements,e=c.elements,f=e[12],g=e[13],h=e[14],i=e[15];a.setXYZ(b,d[0]*f+d[4]*g+d[8]*h+d[12]*i,d[1]*f+d[5]*g+d[9]*h+d[13]*i,d[2]*f+d[6]*g+d[10]*h+d[14]*i)},As=class SkeletonHelper extends Hm{constructor(a){let c=[];Ls(a,c);Rs=c;let d=0,e=c.length;for(let a=0;a<e;++a)if(Ms(c[a]))d=d+6|0;super(Cs(Lo(new Float32Array(d),3),Lo(new Float32Array(d),3)),new _j({vertexColors:!0,depthTest:!1,depthWrite:!1,toneMapped:!1,transparent:!0}));let b=this;b.isSkeletonHelper=!0;b.type="SkeletonHelper";b.root=a;b.bones=Rs;Rs=null;b.matrix=a.matrixWorld;b.matrixAutoUpdate=!1;b.setColors(new bg(255,void 0,void 0),new bg(65280,void 0,void 0))}updateMatrixWorld(a){let b=this,e=b.bones,f=b.geometry,c=f.getAttribute("position");Qs.copy(b.root.matrixWorld).invert();let d=0;for(let a=0;a<e.length;++a){let b=e[a];if(Ms(b)){Ns(c,d,b.matrixWorld);Ns(c,d+1,b.parent.matrixWorld);d=d+2}}f.getAttribute("position").needsUpdate=!0;super.updateMatrixWorld(a)}setColors(a,b){let c=this.geometry.getAttribute("color");for(let d=0;d<+c.count;d=d+2){c.setXYZ(d,a.r,a.g,a.b);c.setXYZ(d+1,b.r,b.g,b.b)}c.needsUpdate=!0;return this}dispose(){super.dispose();Fs(this)}},Bs=class ArrowHelper extends Ck{constructor(a=void 0,b,c,d,e,f){if(a===void 0)a=new pe(0,0,1);if(b===void 0)b=new pe(0,0,0);if(c===void 0)c=1;if(d===void 0)d=16776960;super();if(e===void 0)e=+c*.2;if(f===void 0)f=+e*.2;let g=this;g.type="ArrowHelper";if(Ts===void 0){Ts=Cs(new Tg([0,0,0,0,1,0],3,void 0),null);Us=new Zo(.5,1,5,1);Us.translate(0,-.5,0)}g.position.copy(b);let h=new vm(Ts,Es(d));g.line=h;h.matrixAutoUpdate=!1;g.add(h);let i=new bl(Us,new ek({color:d,toneMapped:!1}));g.cone=i;i.matrixAutoUpdate=!1;g.add(i);g.setDirection(a);g.setLength(c,e,f)}setDirection(a){let b=this.quaternion;if(a.y>.99999)b.set(0,0,0,1);else if(a.y<-.99999)b.set(1,0,0,0);else{Ss.set(+a.z,0,-(+a.x)).normalize();b.setFromAxisAngle(Ss,Math.acos(+a.y))}}setLength(a,b=void 0,c){if(b===void 0)b=+a*.2;if(c===void 0)c=+b*.2;let d=this,e=d.line,f=d.cone;e.scale.set(1,Math.max(1e-4,+a-+b),1);e.updateMatrix();f.scale.set(c,b,c);f.position.y=a;f.updateMatrix()}setColor(a){let b=this;b.line.material.color.set(a);b.cone.material.color.set(a)}copy(a,b=void 0){super.copy(a,!1);let c=this;c.line.copy(a.line);c.cone.copy(a.cone);return this}dispose(){super.dispose();let a=this;Fs(a.line);Fs(a.cone)}},$s=()=>new ek({wireframe:!0,fog:!1,toneMapped:!1}),_s=()=>new _j({fog:!1,toneMapped:!1}),at=a=>{let b=new mj;b.setAttribute("position",a);return b},bt=(a,b,c)=>{if(b!==void 0)a.color.set(b);else a.color.copy(c.color)},ct=(a,b,c,d)=>{a.light=b;a.matrix=b.matrixWorld;a.matrixAutoUpdate=!1;a.color=c;a.type=d;return a},Vs=class PointLightHelper extends bl{constructor(a,b,c){super(new Io(b,4,2),$s());let d=this;d.light=a;d.color=c;d.type="PointLightHelper";d.matrix=a.matrixWorld;d.matrixAutoUpdate=!1;d.update()}dispose(){super.dispose();Fs(this)}update(){let a=this;a.matrixWorldNeedsUpdate=!0;a.light.updateWorldMatrix(!0,!1);bt(a.material,a.color,a.light)}},Ws=class HemisphereLightHelper extends Ck{constructor(a,b,c){super();let d=ct(this,a,c,"HemisphereLightHelper"),e=new hp(b,void 0);e.rotateY(Math.PI*.5);let f=$s();d.material=f;if(d.color===void 0)f.vertexColors=!0;let g=e.getAttribute("position");e.setAttribute("color",new Kg(new Float32Array(+g.count*3|0),3,void 0));d.add(new bl(e,f));d.update()}dispose(){super.dispose();Fs(this.children[0])}update(){let c,a=this,b=a.children[0];if(a.color!==void 0)a.material.color.set(a.color);else{let c=b.geometry.getAttribute("color");gt.copy(a.light.color);ht.copy(a.light.groundColor);let d=+c.count;for(let a=0;a<d;++a){let b=a<d/2?gt:ht;c.setXYZ(a,b.r,b.g,b.b)}c.needsUpdate=!0}a.matrixWorldNeedsUpdate=!0;a.light.updateWorldMatrix(!0,!1);b.lookAt((c=dt.setFromMatrixPosition(a.light.matrixWorld),c.negate()))}},Xs=class DirectionalLightHelper extends Ck{constructor(a,b,c){super();let d=ct(this,a,c,"DirectionalLightHelper"),g=b===void 0?1:+b,e=at(new Tg([-g,g,0,g,g,0,g,-g,0,-g,-g,0,-g,g,0],3,void 0)),f=_s();d.lightPlane=new vm(e,f);d.add(d.lightPlane);e=at(new Tg([0,0,0,0,0,1],3,void 0));d.targetLine=new vm(e,f);d.add(d.targetLine);d.update()}dispose(){super.dispose();let a=this;Fs(a.lightPlane);Fs(a.targetLine)}update(){let a=this,b=a.light;a.matrixWorldNeedsUpdate=!0;b.updateWorldMatrix(!0,!1);b.target.updateWorldMatrix(!0,!1);dt.setFromMatrixPosition(b.matrixWorld);et.setFromMatrixPosition(b.target.matrixWorld);ft.subVectors(et,dt);a.lightPlane.lookAt(et);bt(a.lightPlane.material,a.color,b);bt(a.targetLine.material,a.color,b);a.targetLine.lookAt(et);a.targetLine.scale.z=ft.length()}},Ys=class SpotLightHelper extends Ck{constructor(a,b){let e;super();let c=this,d;c.light=a;c.matrixAutoUpdate=!1;c.color=b;c.type="SpotLightHelper";{let a=new Float32Array(222),b=[0,0,1,0,-1,0,0,1,0,-1];for(let c=0;c<5;++c){a[6*c+3]=b[2*c];a[6*c+4]=b[2*c+1];a[6*c+5]=1}let c=30;for(let b=0;b<32;++b){let d=b/32*Math.PI*2,e=(b+1)/32*Math.PI*2;a[c]=Math.cos(d);a[c+1|0]=Math.sin(d);a[c+2|0]=1;a[c+3|0]=Math.cos(e);a[c+4|0]=Math.sin(e);a[c+5|0]=1;c=c+6|0}d=at(Lo(a,3))}c.cone=(e=_s(),new Hm(d,e));c.add(c.cone);c.update()}dispose(){super.dispose();Fs(this.cone)}update(){let a=this,b=a.light;b.updateWorldMatrix(!0,!1);b.target.updateWorldMatrix(!0,!1);if(a.parent){a.parent.updateWorldMatrix(!0);a.matrix.copy(a.parent.matrixWorld).invert().multiply(b.matrixWorld)}else a.matrix.copy(b.matrixWorld);a.matrixWorldNeedsUpdate=!0;let c=b.distance?b.distance:1e3,d=+c*Math.tan(+b.angle),e=a.cone;e.scale.set(d,d,c);dt.setFromMatrixPosition(b.target.matrixWorld);e.lookAt(dt);bt(e.material,a.color,b)}},Zs=class CameraHelper extends Hm{constructor(a){let c=new mj,d=kt.split(" "),e={};for(let a=0;a<50;++a){let b=d[a];if(e[b]===void 0)e[b]=[];e[b].push(a)}nt=e;c.setAttribute("position",Lo(new Float32Array(150),3));c.setAttribute("color",Lo(new Float32Array(150),3));super(c,new _j({color:16777215,vertexColors:!0,toneMapped:!1}));let b=this;b.type="CameraHelper";b.camera=a;if(b.camera.updateProjectionMatrix)b.camera.updateProjectionMatrix();b.matrix=a.matrixWorld;b.matrixAutoUpdate=!1;b.pointMap=nt;nt=null;b.update();b.setColors(new bg(16755200,void 0,void 0),new bg(16711680,void 0,void 0),new bg(43775,void 0,void 0),new bg(16777215,void 0,void 0),new bg(3355443,void 0,void 0))}setColors(a,b,c,d,e){let f=this.geometry.getAttribute("color");for(let g=0;g<50;++g){let h=e;if(g<24)h=a;else if(g<32)h=b;else if(g<38)h=c;else if(g<40)h=d;f.setXYZ(g,h.r,h.g,h.b)}f.needsUpdate=!0;return this}update(){let a=this,e=a.geometry,f=a.pointMap,g=a.camera;it.copy(g.projectionMatrixInverse);let b=0,c=1;if(g.reversedDepth===!0){b=1;c=0}else if(g.coordinateSystem===2e3)b=-1;else if(g.coordinateSystem!==2001)throw new Error("THREE.CameraHelper.update(): Invalid coordinate system: "+g.coordinateSystem);let d=e.getAttribute("position");for(let a=0;a<21;++a){let g,h,e=(123842>>a&1)!=0?c:b;(g=mt[2*a],h=mt[2*a+1],dt).set(g,h,e).applyMatrix4(it).applyMatrix4(jt);let k=f[lt[a]];if(k!==void 0){let a=k.length;for(let b=0;b<a;++b)d.setXYZ(k[b],dt.x,dt.y,dt.z)}}d.needsUpdate=!0}dispose(){super.dispose();Fs(this)}},ot=(a,b,c)=>{let d=a.get(b);if(d===null)return null;return d[c]},WebGLUtils=function(a,b){return{convert:(c,d="")=>((a,b,c,d)=>{let e=d!==void 0&&_f.getTransfer(d)==="srgb";if(typeof c=="number"){let d=c==1009?5121:c==1017?32819:c==1018?32820:c==35902?35902:c==35899?35899:c==1010?5120:c==1011?5122:c==1012?5123:c==1013?5124:c==1014?5125:c==1015?5126:c==1016?5131:c==1021?6406:c==1022?6407:c==1023?6408:c==1026?6402:c==1027?34041:c==1028?6403:c==1029?36244:c==1030?33319:c==1031?33320:c==1033?36249:c==1020?34042:0;if(d!=0)return d;if(c>=33776&&c<=33779)return e?ot(b,"WEBGL_compressed_texture_s3tc_srgb",c==33776?"COMPRESSED_SRGB_S3TC_DXT1_EXT":c==33777?"COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT":c==33778?"COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT":"COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT"):ot(b,"WEBGL_compressed_texture_s3tc",c==33776?"COMPRESSED_RGB_S3TC_DXT1_EXT":c==33777?"COMPRESSED_RGBA_S3TC_DXT1_EXT":c==33778?"COMPRESSED_RGBA_S3TC_DXT3_EXT":"COMPRESSED_RGBA_S3TC_DXT5_EXT");if(c>=35840&&c<=35843)return ot(b,"WEBGL_compressed_texture_pvrtc",c==35840?"COMPRESSED_RGB_PVRTC_4BPPV1_IMG":c==35841?"COMPRESSED_RGB_PVRTC_2BPPV1_IMG":c==35842?"COMPRESSED_RGBA_PVRTC_4BPPV1_IMG":"COMPRESSED_RGBA_PVRTC_2BPPV1_IMG");if(c==36196||c==37492||c==37496||c>=37488&&c<=37491)return ot(b,"WEBGL_compressed_texture_etc",c==37496?e?"COMPRESSED_SRGB8_ALPHA8_ETC2_EAC":"COMPRESSED_RGBA8_ETC2_EAC":c==37488?"COMPRESSED_R11_EAC":c==37489?"COMPRESSED_SIGNED_R11_EAC":c==37490?"COMPRESSED_RG11_EAC":c==37491?"COMPRESSED_SIGNED_RG11_EAC":e?"COMPRESSED_SRGB8_ETC2":"COMPRESSED_RGB8_ETC2");if(c>=37808&&c<=37821){let a=qt[c-37808];return ot(b,"WEBGL_compressed_texture_astc",e?"COMPRESSED_SRGB8_ALPHA8_ASTC_"+a+"_KHR":"COMPRESSED_RGBA_ASTC_"+a+"_KHR")}if(c==36492||c==36494||c==36495)return ot(b,"EXT_texture_compression_bptc",c==36494?"COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT":c==36495?"COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT":e?"COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT":"COMPRESSED_RGBA_BPTC_UNORM_EXT");if(c>=36283&&c<=36286)return ot(b,"EXT_texture_compression_rgtc",c==36283?"COMPRESSED_RED_RGTC1_EXT":c==36284?"COMPRESSED_SIGNED_RED_RGTC1_EXT":c==36285?"COMPRESSED_RED_GREEN_RGTC2_EXT":"COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT")}let f=a[c];if(f!==void 0)return f;return null})(a,b,c,d)}},rt=class WebGLRenderTarget extends sr{constructor(a=1,b=1,c={}){super(a,b,c);this.isWebGLRenderTarget=!0}},vt=(a,b,c)=>{a.texture=b;a._setTextureOptions(c);a.texture.isRenderTargetTexture=!0},st=class WebGLArrayRenderTarget extends rt{constructor(a=1,b=1,c=1,d={}){super(a,b,d);let e=this;e.isWebGLArrayRenderTarget=!0;e.depth=c;vt(e,new bj(null,a,b,c),d)}},tt=class WebGL3DRenderTarget extends rt{constructor(a=1,b=1,c=1,d={}){super(a,b,d);let e=this;e.isWebGL3DRenderTarget=!0;e.depth=c;vt(e,new aj(null,a,b,c),d)}},ut=class WebGLCubeRenderTarget extends rt{constructor(a=1,b={}){super(a,a,b);let c=this;c.isWebGLCubeRenderTarget=!0;let d={width:a,height:a,depth:1};vt(c,new Vi([d,d,d,d,d,d]),b)}fromEquirectangularTexture(a,b){let c=this,h=c.texture;h.type=b.type;h.colorSpace=b.colorSpace;h.generateMipmaps=b.generateMipmaps;h.minFilter=b.minFilter;h.magFilter=b.magFilter;let f=new bl(new Ho(5,5,5),new Yj({name:"CubemapFromEquirect",uniforms:{tEquirect:{value:b}},vertexShader:`varying vec3 vWorldDirection;
vec3 transformDirection( in vec3 dir, in mat4 matrix ) {
return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );
}
void main() {
vWorldDirection = transformDirection( position, modelMatrix );
#include <begin_vertex>
#include <project_vertex>
}`,fragmentShader:`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
vec3 direction = normalize( vWorldDirection );
vec2 sampleUV = equirectUv( direction );
gl_FragColor = texture2D( tEquirect, sampleUV );
}`,side:1,blending:0})),i=b.minFilter;if(b.minFilter===1008)b.minFilter=1006;new wr(1,10,c).update(a,f);b.minFilter=i;f.geometry.dispose();f.material.dispose();return this}clear(a,b=!0,c=!0,d=!0){let e=a.getRenderTarget();for(let e=0;e<6;++e){a.setRenderTarget(this,e);a.clear(b,c,d)}a.setRenderTarget(e)}},wt=class PMREMGenerator{constructor(a){this.renderer=a;this.cubeSize=0;this.sourceTarget=null;this.cubeCamera=null;this.boxMesh=null;this.cubemapMaterial=null;this.equirectMaterial=null;this.blurMaterial=null;this.ggxMaterial=null;this.integrationMaterial=null;this.cubeCamera=new wr(1,10,null);this.boxMesh=new bl(new Ho(5,5,5),null)}fromScene(a,b=0,c=.1,d=100,e={}){let i=e.size,j=e.position,k=this.renderer;yt(this,i===void 0?256:i);let f=Bt(this),g=Ct(this,!0);if(b>0)g.texture.mipmapsAutoUpdate=!1;let l=k.autoClear,m=k.autoClearColor,n=k.autoClearDepth,o=k.autoClearStencil,p=a.background;k.autoClear=!0;k.autoClearColor=!0;k.autoClearDepth=!0;k.autoClearStencil=!0;if(p===null)a.background=k.getClearColor(Lt);let h=new wr(c,d,g);h.position.copy(j===void 0?Kt:j);h.update(k,a);k.autoClear=l;k.autoClearColor=m;k.autoClearDepth=n;k.autoClearStencil=o;a.background=p;if(b>0){g.texture.mipmapsAutoUpdate=!0;if(this.blurMaterial===null)this.blurMaterial=Ht("PMREMSphericalGaussianBlur",{envMap:{value:null},sigma:{value:0}},`#define SAMPLES 20
#define GOLDEN_ANGLE 2.39996322973
varying vec3 vWorldDirection;uniform samplerCube envMap;uniform float sigma;
#include <common>
void main(){vec3 outputDirection=normalize(vWorldDirection);vec3 up=abs(outputDirection.z)<0.999?vec3(0.0,0.0,1.0):vec3(1.0,0.0,0.0);vec3 tangent=normalize(cross(up,outputDirection));vec3 bitangent=cross(outputDirection,tangent);float thetaMax=min(3.0*sigma,PI);float truncation=1.0-exp(-0.5*thetaMax*thetaMax/(sigma*sigma));vec3 accumColor=vec3(0.0);float accumWeight=0.0;for(int i=0;i<SAMPLES;i++){float stratum=(float(i)+0.5)/float(SAMPLES);float theta=sigma*sqrt(-2.0*log(1.0-stratum*truncation));float phi=float(i)*GOLDEN_ANGLE;vec3 offset=cos(phi)*tangent+sin(phi)*bitangent;vec3 sampleDirection=cos(theta)*outputDirection+sin(theta)*offset;float weight=sin(theta)/theta;accumColor+=weight*textureLod(envMap,sampleDirection,0.0).rgb;accumWeight+=weight;}gl_FragColor=vec4(accumColor/accumWeight,1.0);}`);let c=this.blurMaterial,d=c.uniforms,e=this.sourceTarget;d.sigma.value=Math.min(b,Math.PI)/1.4142135623730951;d.envMap.value=e.texture;Et(this,f,0,c);d.envMap.value=f.texture;Et(this,e,0,c)}Gt(this,f);return f}fromEquirectangular(a,b=null){return zt(this,a,b)}fromCubemap(a,b=null){return zt(this,a,b)}compileCubemapShader(){if(this.cubemapMaterial===null){this.cubemapMaterial=Jt();Dt(this,this.cubemapMaterial)}}compileEquirectangularShader(){if(this.equirectMaterial===null){this.equirectMaterial=It();Dt(this,this.equirectMaterial)}}dispose(){if(this.sourceTarget!==null)this.sourceTarget.dispose();if(this.cubemapMaterial!==null)this.cubemapMaterial.dispose();if(this.equirectMaterial!==null)this.equirectMaterial.dispose();if(this.blurMaterial!==null)this.blurMaterial.dispose();if(this.ggxMaterial!==null)this.ggxMaterial.dispose();if(this.integrationMaterial!==null)this.integrationMaterial.dispose();this.boxMesh.geometry.dispose()}},xt=(a,b)=>b>0?1-Math.sqrt(1-a/b):0,yt=(a,b)=>{a.cubeSize=Math.max(256,Math.pow(2,Math.floor(Math.log(b)/.6931471805599453)))},zt=(a,b,c)=>{if(b.mapping===301||b.mapping===302){let c=b.image;yt(a,c.length===0?256:c[0].width?c[0].width:c[0].image.width)}else yt(a,b.image.width/4);let d=c?c:Bt(a);Ft(a,b);Gt(a,d);return d},At=(a,b,c)=>new ut(a,{minFilter:1008,generateMipmaps:b,type:1016,colorSpace:hd,depthBuffer:c}),Bt=a=>{let d=a.cubeSize,b=At(d,!1,!1),e=b.texture,f=Math.log2(d)-3;for(let a=0;+a<=f;a=a+1|0)e.mipmaps.push({width:d>>a,height:d>>a});e.name="PMREM";e.isPMREMTexture=!0;return b},Ct=(a,b)=>{let c=a.cubeSize,d=a.sourceTarget;if(d===null||d.width!==c||b&&d.depthBuffer===!1){if(d!==null)d.dispose();a.sourceTarget=At(c,!0,b)}return a.sourceTarget},Dt=(a,b)=>{a.boxMesh.material=b;a.renderer.compile(a.boxMesh,a.cubeCamera.children[0])},Et=(a,b,c,d)=>{let e=a.boxMesh,f=a.cubeCamera;e.material=d;f.renderTarget=b;f.activeMipmapLevel=c;let g=b.width>>c,h=b.viewport;h.set(0,0,g,g);f.update(a.renderer,e);h.set(0,0,b.width,b.height)},Ft=(a,b)=>{let c=null;if(b.mapping===301||b.mapping===302){if(a.cubemapMaterial===null)a.cubemapMaterial=Jt();c=a.cubemapMaterial;c.uniforms.flipEnvMap.value=b.isRenderTargetTexture===!1?-1:1}else{if(a.equirectMaterial===null)a.equirectMaterial=It();c=a.equirectMaterial}c.uniforms.envMap.value=b;Et(a,Ct(a,!1),0,c)},Gt=(a,b)=>{if(a.ggxMaterial===null){a.ggxMaterial=Ht("PMREMGGXConvolution",{envMap:{value:null},roughness:{value:0},lodBias:{value:0}},`#define GGX_SAMPLES 256u
varying vec3 vWorldDirection;uniform samplerCube envMap;uniform float roughness;uniform float lodBias;
#include <common>
float radicalInverse_VdC(uint bits){bits=(bits<<16u)|(bits>>16u);bits=((bits&0x55555555u)<<1u)|((bits&0xAAAAAAAAu)>>1u);bits=((bits&0x33333333u)<<2u)|((bits&0xCCCCCCCCu)>>2u);bits=((bits&0x0F0F0F0Fu)<<4u)|((bits&0xF0F0F0F0u)>>4u);bits=((bits&0x00FF00FFu)<<8u)|((bits&0xFF00FF00u)>>8u);return float(bits)*2.3283064365386963e-10;}vec2 hammersley(uint i,uint N){return vec2(float(i)/float(N),radicalInverse_VdC(i));}void main(){vec3 N=normalize(vWorldDirection);if(roughness<0.001){gl_FragColor=vec4(textureLod(envMap,N,0.0).rgb,1.0);return;}float alpha=roughness*roughness;float alpha2=alpha*alpha;vec3 up=abs(N.z)<0.999?vec3(0.0,0.0,1.0):vec3(1.0,0.0,0.0);vec3 tangent=normalize(cross(up,N));vec3 bitangent=cross(N,tangent);vec3 prefilteredColor=vec3(0.0);float totalWeight=0.0;for(uint i=0u;i<GGX_SAMPLES;i++){vec2 Xi=hammersley(i,GGX_SAMPLES);float invQ=1.0/(1.0-Xi.x+alpha2*Xi.x);float NdotL=(1.0-Xi.x-alpha2*Xi.x)*invQ;if(NdotL>0.0){float phi=2.0*PI*Xi.y;float sinTheta=2.0*alpha*sqrt(Xi.x*(1.0-Xi.x))*invQ;vec3 L=N*NdotL+(tangent*cos(phi)+bitangent*sin(phi))*sinTheta;float d=alpha2*invQ;float lod=max(log2(d)+lodBias,0.0);prefilteredColor+=textureLod(envMap,L,lod).rgb*NdotL;totalWeight+=NdotL;}}gl_FragColor=vec4(prefilteredColor/totalWeight,1.0);}`);a.integrationMaterial=Ht("PMREMGGXIntegration",{envMap:{value:null},roughness:{value:0},sourceLod:{value:0},sourceSize:{value:16}},"varying vec3 vWorldDirection;uniform samplerCube envMap;uniform float roughness;uniform float sourceLod;uniform int sourceSize;void main(){vec3 N=normalize(vWorldDirection);float alpha=roughness*roughness;float alpha2=alpha*alpha;float texelSize=2.0/float(sourceSize);vec3 prefilteredColor=vec3(0.0);float totalWeight=0.0;for(int face=0;face<3;face++){for(int y=0;y<sourceSize;y++){for(int x=0;x<sourceSize;x++){vec2 uv=(vec2(x,y)+0.5)*texelSize-1.0;vec3 texelDirection=face==0?vec3(1.0,uv):(face==1?vec3(uv.x,1.0,uv.y):vec3(uv,1.0));float invDistance=inversesqrt(1.0+dot(uv,uv));float NdotL=dot(N,texelDirection);texelDirection*=NdotL<0.0?-1.0:1.0;NdotL=abs(NdotL)*invDistance;float d=1.0+alpha2+(alpha2-1.0)*NdotL;float weight=NdotL*invDistance*invDistance*invDistance/(d*d);prefilteredColor+=textureLod(envMap,texelDirection,sourceLod).rgb*weight;totalWeight+=weight;}}}gl_FragColor=vec4(prefilteredColor/totalWeight,1.0);}")}let c=a.cubeSize,d=b.texture.mipmaps.length-1|0,e=a.ggxMaterial.uniforms,f=a.sourceTarget.texture;e.envMap.value=f;let g=a.integrationMaterial.uniforms;g.envMap.value=f;g.sourceLod.value=Math.log2(c/16);for(let f=0;f<=d;f=f+1|0){let h=xt(+f,+d);if(f>(d-3|0)){g.roughness.value=h;Et(a,b,f,a.integrationMaterial)}else{e.roughness.value=h;e.lodBias.value=h>0?Math.log2(c)+.5*Math.log2(6/(256*Math.pow(h,4)))+.5:0;Et(a,b,f,a.ggxMaterial)}}},Ht=(a,b,c)=>new Yj({name:a,uniforms:b,vertexShader:kr.cube_vert,fragmentShader:c,side:1,blending:0,depthTest:!1,depthWrite:!1}),It=()=>Ht("PMREMEquirectangularToCubemap",{envMap:{value:null}},`varying vec3 vWorldDirection;uniform sampler2D envMap;
#include <common>
void main(){vec3 direction=normalize(vWorldDirection);vec3 dx=dFdx(direction)*0.25;vec3 dy=dFdy(direction)*0.25;vec3 color=textureLod(envMap,equirectUv(normalize(direction-dx-dy)),0.0).rgb;color+=textureLod(envMap,equirectUv(normalize(direction+dx-dy)),0.0).rgb;color+=textureLod(envMap,equirectUv(normalize(direction-dx+dy)),0.0).rgb;color+=textureLod(envMap,equirectUv(normalize(direction+dx+dy)),0.0).rgb;gl_FragColor=vec4(color*0.25,1.0);}`),Jt=()=>Ht("PMREMCubemapToCubemap",{envMap:{value:null},flipEnvMap:{value:-1}},"varying vec3 vWorldDirection;uniform samplerCube envMap;uniform float flipEnvMap;void main(){gl_FragColor=vec4(textureCube(envMap,vec3(flipEnvMap*vWorldDirection.x,vWorldDirection.yz)).rgb,1.0);}"),Nt=()=>{let a=new al;a.matrixAutoUpdate=!1;a.visible=!1;return a},Ot=()=>{let a=Nt();a.hasLinearVelocity=!1;a.linearVelocity=new pe;a.hasAngularVelocity=!1;a.angularVelocity=new pe;return a},Pt=(a,b)=>{if(a.targetRay!==null)a.targetRay.dispatchEvent(b);if(a.grip!==null)a.grip.dispatchEvent(b);if(a.hand!==null)a.hand.dispatchEvent(b)},Qt=(a,b)=>{a.matrix.fromArray(b.transform.matrix);a.matrix.decompose(a.position,a.quaternion,a.scale);a.matrixWorldNeedsUpdate=!0;let c=b.linearVelocity;a.hasLinearVelocity=!!c;if(c)a.linearVelocity.copy(c);c=b.angularVelocity;a.hasAngularVelocity=!!c;if(c)a.angularVelocity.copy(c)},Rt=(a,b)=>{let c=a.joints,d=b.jointName;if(c[d]===void 0){let b=Nt();c[d]=b;a.add(b)}return c[d]},Mt=class WebXRController{constructor(){this.c={targetRay:null,grip:null,hand:null}}getHandSpace(){let a=this.c;if(a.hand===null){let b=Nt();b.joints={};b.inputState={pinching:!1};a.hand=b}return a.hand}getTargetRaySpace(){let a=this.c;if(a.targetRay===null)a.targetRay=Ot();return a.targetRay}getGripSpace(){let a=this.c;if(a.grip===null){let b=Ot();b.eventsEnabled=!1;a.grip=b}return a.grip}dispatchEvent(a){Pt(this.c,a);return this}connect(a){let b=this.c;if(a&&a.hand){let c=b.hand;if(c)for(let b of a.hand.values())Rt(c,b)}Pt(b,{type:"connected",data:a});return this}disconnect(a){let b=this.c;Pt(b,{type:"disconnected",data:a});if(b.targetRay!==null)b.targetRay.visible=!1;if(b.grip!==null)b.grip.visible=!1;if(b.hand!==null)b.hand.visible=!1;return this}update(a,b,c){let g=this.c,d=null,e=null,f=!1,h=g.targetRay,i=g.grip,j=g.hand;if(a&&b.session.visibilityState!=="visible-blurred"){if(j&&a.hand){f=!0;for(let d of a.hand.values()){let e=b.getJointPose(d,c),f=Rt(j,d);if(e!==null){f.matrix.fromArray(e.transform.matrix);f.matrix.decompose(f.position,f.quaternion,f.scale);f.matrixWorldNeedsUpdate=!0;f.jointRadius=e.radius}f.visible=e!==null}let e=j.joints,d=e["index-finger-tip"].position.distanceTo(e["thumb-tip"].position),h=j.inputState;if(h.pinching&&d>.025){h.pinching=!1;Pt(g,{type:"pinchend",handedness:a.handedness})}else if(!h.pinching&&d<=.015){h.pinching=!0;Pt(g,{type:"pinchstart",handedness:a.handedness})}}else if(i!==null&&a.gripSpace){e=b.getPose(a.gripSpace,c);if(e!==null){Qt(i,e);if(i.eventsEnabled)i.dispatchEvent({type:"gripUpdated",data:a})}}if(h!==null){d=b.getPose(a.targetRaySpace,c);if(d===null&&e!==null)d=e;if(d!==null){Qt(h,d);Pt(g,St)}}}if(h!==null)h.visible=d!==null;if(i!==null)i.visible=e!==null;if(j!==null)j.visible=f;return this}},m={},n=null,L=[],M=1234567,Q=Math.PI/180,N=Q,R=180/Math.PI,O=R,P={DEG2RAD:Q,RAD2DEG:R,generateUUID:o,clamp:p,euclideanModulo:q,mapLinear:function(a,b,c,d,e){return d+(a-b)*(e-d)/(c-b)},inverseLerp:function(a,b,c){return a!=b?(c-a)/(b-a):0},lerp:t,damp:function(a,b,c,d){return t(a,b,1-Math.exp(-c*d))},pingpong:function(a,b=1){return b-Math.abs(q(a,b*2)-b)},smoothstep:function(a,b,c){let d;return a<=b?0:a>=c?1:(d=(a-b)/(c-b),d*d*(3-2*d))},smootherstep:function(a,b,c){let d;return a<=b?0:a>=c?1:(d=(a-b)/(c-b),d*d*d*(d*(d*6-15)+10))},randInt:function(a,b){return a+Math.floor(Math.random()*(b-a+1))},randFloat:function(a,b){return a+Math.random()*(b-a)},randFloatSpread:function(a){return a*(.5-Math.random())},seededRandom:function(a){if(a!==void 0)M=a;M=M+1831565813;let b=M|0;b=Math.imul(b^b>>>15,b|1);b=b^(b+Math.imul(b^b>>>7,b|61)|0);let d=b^b>>>14,c=+d;if(d<0)c=c+4294967296;return c/4294967296},degToRad:function(a){return a*N},radToDeg:function(a){return a*O},isPowerOfTwo:function(a){return a>0&&Number.isInteger(a)&&Math.pow(2,Math.round(Math.log2(a)))==a},ceilPowerOfTwo:function(a){return Math.pow(2,Math.ceil(Math.log(a)/.6931471805599453))},floorPowerOfTwo:function(a){return Math.pow(2,Math.floor(Math.log(a)/.6931471805599453))},setQuaternionFromProperEuler:function(a,b,c,d,e){let f=Math.cos(c/2),g=Math.sin(c/2),h=Math.cos((b+d)/2),i=Math.sin((b+d)/2),j=Math.cos((b-d)/2),k=Math.sin((b-d)/2),l=Math.cos((d-b)/2),m=Math.sin((d-b)/2);if(e==="XYX")a.set(f*i,g*j,g*k,f*h);else if(e==="YZY")a.set(g*k,f*i,g*j,f*h);else if(e==="ZXZ")a.set(g*j,g*k,f*i,f*h);else if(e==="XZX")a.set(f*i,g*m,g*l,f*h);else if(e==="YXY")a.set(g*l,f*i,g*m,f*h);else if(e==="ZYZ")a.set(g*m,g*l,f*i,f*h);else warn("MathUtils: .setQuaternionFromProperEuler() encountered an unknown order: "+e)},normalize:K,denormalize:J},W=S.prototype;W.isVector2=!0;c(W,"width",function(){return this.x},function(a){this.x=a});c(W,"height",function(){return this.y},function(a){this.y=a});let aa=Y;b(aa,"slerpFlat",Z);b(aa,"multiplyQuaternionsFlat",function(a,b,c,d,e,f){let g=c[d],h=c[d+1],i=c[d+2],j=c[d+3],k=e[f],l=e[f+1],m=e[f+2],n=e[f+3];a[b]=g*n+j*k+h*m-i*l;a[b+1]=h*n+j*l+i*k-g*m;a[b+2]=i*n+j*m+g*l-h*k;a[b+3]=j*n-g*k-h*l-i*m;return a});let ca=aa.prototype;c(ca,"x",function(){return this._x},function(a){this._x=a;this._onChangeCallback()});c(ca,"y",function(){return this._y},function(a){this._y=a;this._onChangeCallback()});c(ca,"z",function(){return this._z},function(a){this._z=a;this._onChangeCallback()});c(ca,"w",function(){return this._w},function(a){this._w=a;this._onChangeCallback()});b(ca,"_onChangeCallback",function(){});let fa=new da(void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0);da.prototype.isMatrix3=!0;let ga="187",ha={LEFT:0,MIDDLE:1,RIGHT:2,ROTATE:0,DOLLY:1,PAN:2},ia={ROTATE:0,PAN:1,DOLLY_PAN:2,DOLLY_ROTATE:3},ja=0,ka=1,la=2,ma=3,na=0,oa=1,pa=2,qa=3,ra=0,sa=1,ta=2,ua=0,va=1,wa=2,xa=3,ya=4,za=5,Aa=6,Ba=100,Ca=101,Da=102,Ea=103,Fa=104,Ga=200,Ha=201,Ia=202,Ja=203,Ka=204,La=205,Ma=206,Na=207,Oa=208,Pa=209,Qa=210,Ra=211,Sa=212,Ta=213,Ua=214,Va=0,Wa=1,Xa=2,Ya=3,Za=4,$a=5,_a=6,ab=7,bb=0,cb=1,db=2,eb=0,fb=1,gb=2,hb=3,ib=4,jb=5,kb=6,lb=7,mb="attached",nb="detached",ob=300,pb=301,qb=302,rb=303,sb=304,tb=1e3,ub=1001,vb=1002,wb=1003,xb=1004,yb=1004,zb=1005,Ab=1005,Bb=1006,Cb=1007,Db=1007,Eb=1008,Fb=1008,Gb=1009,Hb=1010,Ib=1011,Jb=1012,Kb=1013,Lb=1014,Mb=1015,Nb=1016,Ob=1017,Pb=1018,Qb=1020,Rb=35902,Sb=35899,Tb=1021,Ub=1022,Vb=1023,Wb=1026,Xb=1027,Yb=1028,Zb=1029,$b=1030,_b=1031,ac=1032,bc=1033,cc=33776,dc=33777,ec=33778,fc=33779,gc=35840,hc=35841,ic=35842,jc=35843,kc=36196,lc=37492,mc=37496,nc=37488,oc=37489,pc=37490,qc=37491,rc=37808,sc=37809,tc=37810,uc=37811,vc=37812,wc=37813,xc=37814,yc=37815,zc=37816,Ac=37817,Bc=37818,Cc=37819,Dc=37820,Ec=37821,Fc=36492,Gc=36494,Hc=36495,Ic=36283,Jc=36284,Kc=36285,Lc=36286,Mc=2200,Nc=2201,Oc=2202,Pc=2300,Qc=2301,Rc=2302,Sc=2303,Tc=2400,Uc=2401,Vc=2402,Wc=2500,Xc=2501,Yc=0,Zc=1,$c=2,_c=3200,ad=3201,bd=3202,cd=3203,dd=0,ed=1,fd="",gd="srgb",hd="srgb-linear",id="linear",jd="srgb",kd="",ld="rg",md="ga",nd=0,od=7680,pd=7681,qd=7682,rd=7683,sd=34055,td=34056,ud=5386,vd=512,wd=513,xd=514,yd=515,zd=516,Ad=517,Bd=518,Cd=519,Dd=512,Ed=513,Fd=514,Gd=515,Hd=516,Id=517,Jd=518,Kd=519,Ld=35044,Md=35048,Nd=35040,Od=35045,Pd=35049,Qd=35041,Rd=35046,Sd=35050,Td=35042,Ud="100",Vd="300 es",Wd=2e3,Xd=2001,Yd={COMPUTE:"compute",RENDER:"render"},Zd={PERSPECTIVE:"perspective",LINEAR:"linear",FLAT:"flat"},$d=du(["NORMAL","CENTROID","SAMPLE","FIRST","EITHER"],["normal","centroid","sample","first","either"]),_d=du(["TEXTURE_COMPARE"],["depthTextureCompare"]),ae={NONE:0,SHARED:1,FULL:2},ee={},fe={z:0},ge=ce(),he={x:0,y:0,z:0},ie={x:1,y:1,z:1};be.prototype.isMatrix4=!0;let le=null,me=null,oe=je.prototype;c(oe,"x",function(){return this._x},function(a){this._x=a;this._onChangeCallback()});c(oe,"y",function(){return this._y},function(a){this._y=a;this._onChangeCallback()});c(oe,"z",function(){return this._z},function(a){this._z=a;this._onChangeCallback()});c(oe,"order",function(){return this._order},function(a){this._order=a;this._onChangeCallback()});b(oe,"_onChangeCallback",function(){});je.DEFAULT_ORDER="XYZ";let te=new pe,ue=null,we=pe.prototype;we.isVector3=!0;let Be=xe.prototype;Be.isVector4=!0;c(Be,"width",function(){return this.z},function(a){this.z=a});c(Be,"height",function(){return this.w},function(a){this.w=a});let De=new pe,Ee=new pe,Fe=new pe,Ge=new pe,He=new pe,Ie=new pe,Je=new pe,Le=null,Me=new pe,Ne=new pe,Qe=new pe,Re=new Oe,Se=new pe,Te=new pe,Ue=new pe,Ve=new pe,We=new pe,Xe=new pe,Ye=new pe,Ze=new pe,$e=new pe;new pe;let af=new pe,bf=new pe,cf=null,ef=new S,gf=ff.prototype;b(gf,"interpolate_",function(){throw new Error("THREE.Interpolant: Call to abstract method.")});b(gf,"intervalChanged_",function(){});let yf=new pe,zf=new pe,Af=new pe,Bf=new pe,Cf=new pe,Df=new pe,Ef=new pe,Ff={x:0,y:0,z:0,w:0},Gf={x:0,y:0,z:0,w:0},Hf={x:0,y:0,z:0,w:0},Jf=new pe,Kf=new pe,Lf=new pe,Mf=new pe,Pf=null,Qf=null,Sf=null;Vf.prototype.isMatrix2=!0;let ag;{let f={enabled:!0,workingColorSpace:hd,spaces:{},convert:function(a,b,c){return $f(this,a,b,c)},workingToColorSpace:function(a,b){return this.convert(a,this.workingColorSpace,b)},colorSpaceToWorking:function(a,b){return this.convert(a,b,this.workingColorSpace)},getPrimaries:function(a){return this.spaces[a].primaries},getTransfer:function(a){return a===fd?id:this.spaces[a].transfer},getToneMappingMode:function(a){return this.spaces[a].outputColorSpaceConfig.toneMappingMode||"standard"},getLuminanceCoefficients:function(a,b=void 0){return a.fromArray(this.spaces[b===void 0?this.workingColorSpace:b].luminanceCoefficients)},define:function(a){Object.assign(this.spaces,a)},_getMatrix:function(a,b,c){return a.copy(this.spaces[c].fromXYZ).multiply(this.spaces[b].toXYZ)},_getDrawingBufferColorSpace:function(a){return this.spaces[a].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(a=void 0){return this.spaces[a===void 0?this.workingColorSpace:a].workingColorSpaceConfig.unpackColorSpace}},a=[.64,.33,.3,.6,.15,.06],b=[.2126,.7152,.0722],c=[.3127,.329],d=new da(void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0).set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),e=new da(void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0).set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715);f.define({"srgb-linear":{primaries:a,whitePoint:c,transfer:id,toXYZ:d,fromXYZ:e,luminanceCoefficients:b,workingColorSpaceConfig:{unpackColorSpace:gd},outputColorSpaceConfig:{drawingBufferColorSpace:gd}},srgb:{primaries:a,whitePoint:c,transfer:jd,toXYZ:d,fromXYZ:e,luminanceCoefficients:b,outputColorSpaceConfig:{drawingBufferColorSpace:gd}}});ag=f}let _f=ag,fg=eu("aliceblue|antiquewhite|aqua|aquamarine|azure|beige|bisque|black|blanchedalmond|blue|blueviolet|brown|burlywood|cadetblue|chartreuse|chocolate|coral|cornflowerblue|cornsilk|crimson|cyan|darkblue|darkcyan|darkgoldenrod|darkgray|darkgreen|darkgrey|darkkhaki|darkmagenta|darkolivegreen|darkorange|darkorchid|darkred|darksalmon|darkseagreen|darkslateblue|darkslategray|darkslategrey|darkturquoise|darkviolet|deeppink|deepskyblue|dimgray|dimgrey|dodgerblue|firebrick|floralwhite|forestgreen|fuchsia|gainsboro|ghostwhite|gold|goldenrod|gray|green|greenyellow|grey|honeydew|hotpink|indianred|indigo|ivory|khaki|lavender|lavenderblush|lawngreen|lemonchiffon|lightblue|lightcoral|lightcyan|lightgoldenrodyellow|lightgray|lightgreen|lightgrey|lightpink|lightsalmon|lightseagreen|lightskyblue|lightslategray|lightslategrey|lightsteelblue|lightyellow|lime|limegreen|linen|magenta|maroon|mediumaquamarine|mediumblue|mediumorchid|mediumpurple|mediumseagreen|mediumslateblue|mediumspringgreen|mediumturquoise|mediumvioletred|midnightblue|mintcream|mistyrose|moccasin|navajowhite|navy|oldlace|olive|olivedrab|orange|orangered|orchid|palegoldenrod|palegreen|paleturquoise|palevioletred|papayawhip|peachpuff|peru|pink|plum|powderblue|purple|rebeccapurple|red|rosybrown|royalblue|saddlebrown|salmon|sandybrown|seagreen|seashell|sienna|silver|skyblue|slateblue|slategray|slategrey|snow|springgreen|steelblue|tan|teal|thistle|tomato|turquoise|violet|wheat|white|whitesmoke|yellow|yellowgreen",[15792383,16444375,65535,8388564,15794175,16119260,16770244,0,16772045,255,9055202,10824234,14596231,6266528,8388352,13789470,16744272,6591981,16775388,14423100,65535,139,35723,12092939,11119017,25600,11119017,12433259,9109643,5597999,16747520,10040012,9109504,15308410,9419919,4734347,3100495,3100495,52945,9699539,16716947,49151,6908265,6908265,2003199,11674146,16775920,2263842,16711935,14474460,16316671,16766720,14329120,8421504,32768,11403055,8421504,15794160,16738740,13458524,4915330,16777200,15787660,15132410,16773365,8190976,16775885,11393254,15761536,14745599,16448210,13882323,9498256,13882323,16758465,16752762,2142890,8900346,7833753,7833753,11584734,16777184,65280,3329330,16445670,16711935,8388608,6737322,205,12211667,9662683,3978097,8087790,64154,4772300,13047173,1644912,16121850,16770273,16770229,16768685,128,16643558,8421376,7048739,16753920,16729344,14315734,15657130,10025880,11529966,14381203,16773077,16767673,13468991,16761035,14524637,11591910,8388736,6697881,16711680,12357519,4286945,9127187,16416882,16032864,3050327,16774638,10506797,12632256,8900331,6970061,7372944,7372944,16775930,65407,4620980,13808780,32896,14204888,16737095,4251856,15631086,16113331,16777215,16119285,16776960,10145074]),gg={h:0,s:0,l:0},hg={h:0,s:0,l:0},ig=/^(\w+)\(([^\)]*)\)/,jg=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/,kg=/^\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/,lg=/^\s*([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/,mg=/^\#([A-Fa-f\d]+)$/,ng=new bg(void 0,void 0,void 0),rg=function(){if(this._document.hidden===!1)this.reset()},vg=0,yg=new ArrayBuffer(4),zg=new Float32Array(yg),Ag=new Uint32Array(yg),Bg=new Uint32Array(512),Cg=new Uint32Array(512),Dg=new Uint32Array(2048),Eg=new Uint32Array(64),Fg=new Uint32Array(64),Ig;for(let a=0;a<256;++a){let b=a-127;if(b<-27){Bg[a]=0;Bg[a|256]=32768;Cg[a]=24;Cg[a|256]=24}else if(b<-14){Bg[a]=1024>>(-b|0)-14;Bg[a|256]=1024>>(-b|0)-14|32768;Cg[a]=(-b|0)-1;Cg[a|256]=(-b|0)-1}else if(b<=15){Bg[a]=b+15<<10;Bg[a|256]=b+15<<10|32768;Cg[a]=13;Cg[a|256]=13}else if(b<128){Bg[a]=31744;Bg[a|256]=64512;Cg[a]=24;Cg[a|256]=24}else{Bg[a]=31744;Bg[a|256]=64512;Cg[a]=13;Cg[a|256]=13}}for(let a=1;a<1024;++a){let b=a<<13,c=0;while((b&8388608)==0){b=b<<1;c=c-8388608|0}b=b&~8388608;c=c+947912704|0;Dg[a]=b|c}for(let a=1024;a<2048;++a)Dg[a]=939524096+(a-1024<<13);for(let a=1;a<31;++a)Eg[a]=a<<23;Eg[31]=1199570944;Eg[32]=-2147483647-1;for(let a=33;a<63;++a)Eg[a]=-2147483647-1+(a-32<<23);Eg[63]=-947912704;for(let a=1;a<64;++a)if(a!=32)Fg[a]=1024;{let a=zg,b=Ag,c=Bg,d=Cg;Ig=e=>{if(Math.abs(e)>65504)warn("DataUtils.toHalfFloat(): Value out of range.");a[0]=Math.max(-65504,Math.min(65504,e));let f=b[0]|0,g=f>>23&511;return(c[g]|0)+((f&8388607)>>(d[g]|0))|0}}let Gg=Ig,Jg;{let a=zg,b=Ag,c=Dg,d=Eg,e=Fg;Jg=f=>{let g=f>>10;return g<0||g>63?0:(b[0]=(c[(e[g]|0)+(f&1023)|0]|0)+(d[g]|0)|0,a[0])}}let Hg=Jg,Wg=Int8Array,Xg=Uint8Array,Yg=Uint8ClampedArray,Zg=Int16Array,$g=Uint16Array,_g=Int32Array,ah=Uint32Array,bh=Float32Array,ch=0,eh=Kg.prototype;Object.setPrototypeOf(eh,og.prototype);Object.setPrototypeOf(Kg,og);let dh=function(a){if(a===!0)this.version=this.version+1};Object.defineProperty(dh,"name",{value:"set needsUpdate",configurable:!0});c(eh,"needsUpdate",void 0,dh);let hh=function(a){if(a===!0)this.version=this.version+1};Object.defineProperty(hh,"name",{value:"set needsUpdate",configurable:!0});c(gh.prototype,"needsUpdate",void 0,hh);let kh=Uint32Array;c(ih.prototype,"needsUpdate",void 0,function(a){if(a===!0)this.version=this.version+1});let oh=mh.prototype;c(oh,"count",function(){return this.data.count},void 0);c(oh,"array",function(){return this.data.array},void 0);c(oh,"needsUpdate",void 0,function(a){this.data.needsUpdate=a});let sh={enabled:!1,files:{},add:function(a,b){return this.enabled===!1?void 0:ph(a)?void 0:(this.files[a]=b,void 0)},get:function(a){return this.enabled===!1?void 0:ph(a)?void 0:this.files[a]},remove:function(a){delete this.files[a]},clear:function(){this.files={}}};qh(sh.add,"add");qh(sh.get,"get");qh(sh.remove,"remove");qh(sh.clear,"clear");let rh=sh;c(th.prototype,"abortController",function(){if(!this._abortController)this._abortController=new AbortController;return this._abortController},void 0);let uh=new th(void 0,void 0,void 0),wh=vh.prototype;b(wh,"load",function(){});b(wh,"parse",function(){});b(wh,"abort",function(){return this});let Bh=/^https?:\/\//i,Ch=/^\//,Dh=/(^https?:\/\/[^\/]+).*/i,Eh=/^(https?:)?\/\//i,Fh=/^data:.*,.*$/i,Gh=/^blob:.*$/i,Lh={},Mh=/charset="?([^;"\s]*)"?/i,Oh=new WeakMap,Sh,Vh=new WeakMap,bi=Array.prototype.slice,ci=new Float32Array(0).constructor,gi=di,hi=function(a){let c=a.constructor,b;if(c.toJSON!==this.toJSON)b=c.toJSON(a);else{b={name:a.name,times:Xh(a.times,Array),values:Xh(a.values,Array)};let c=a.getInterpolation();if(c!==a.DefaultInterpolation)b.interpolation=c;if(Yh(a.settings))b.settings={inTangents:Xh(a.settings.inTangents,Array),outTangents:Xh(a.settings.outTangents,Array)}}b.type=a.ValueTypeName;return b};Object.defineProperty(hi,"name",{value:"toJSON",configurable:!0});b(gi,"toJSON",hi);let ii=gi.prototype;ii.ValueTypeName="";ii.TimeBufferType=ci;ii.ValueBufferType=ci;ii.DefaultInterpolation=2301;let ki=ji.prototype;ki.ValueTypeName="bool";ki.ValueBufferType=Array;ki.DefaultInterpolation=2300;ki.InterpolantFactoryMethodLinear=void 0;ki.InterpolantFactoryMethodSmooth=void 0;li.prototype.ValueTypeName="color";mi.prototype.ValueTypeName="number";let pi=ni.prototype,oi=function(a){return new of(this.times,this.values,this.getValueSize(),a)};Object.defineProperty(oi,"name",{value:"InterpolantFactoryMethodLinear",configurable:!0});b(pi,"InterpolantFactoryMethodLinear",oi);pi.ValueTypeName="quaternion";pi.InterpolantFactoryMethodSmooth=void 0;let ri=qi.prototype;ri.ValueTypeName="string";ri.ValueBufferType=Array;ri.DefaultInterpolation=2300;ri.InterpolantFactoryMethodLinear=void 0;ri.InterpolantFactoryMethodSmooth=void 0;si.prototype.ValueTypeName="vector";let yi=/^([\w-]*?)([\d]+)$/,zi=ti;xi(zi,"parse",function(a){let b=[],f=a.tracks,c=1/(a.fps||1),d=f.length;for(let a=0;a!==d;a=a+1)b.push(vi(f[a]).scale(c));let e=new this(a.name,a.duration,b,a.blendMode);e.uuid=a.uuid;e.userData=JSON.parse(a.userData||"{}");return e});xi(zi,"toJSON",a=>{let b=[],e=a.tracks,f={name:a.name,duration:a.duration,tracks:b,uuid:a.uuid,blendMode:a.blendMode,userData:JSON.stringify(a.userData)},c=e.length,d=di;for(let a=0;a!==c;a=a+1)b.push(d.toJSON(e[a]));return f});let Ji,Oi=[].constructor,Pi=0;c(Ki.prototype,"needsUpdate",void 0,function(a){if(a===!0)this.version=this.version+1});let Ri=0,Si=new pe,Ti=Qi.prototype;Object.setPrototypeOf(Ti,og.prototype);Object.setPrototypeOf(Qi,og);c(Ti,"width",function(){return this.source.getSize(Si).x},void 0);c(Ti,"height",function(){return this.source.getSize(Si).y},void 0);c(Ti,"depth",function(){return this.source.getSize(Si).z},void 0);c(Ti,"image",function(){return this.source.data},function(a){this.source.data=a});c(Ti,"needsUpdate",void 0,function(a){if(a===!0){this.version=this.version+1;this.source.needsUpdate=!0}});c(Ti,"needsPMREMUpdate",void 0,function(a){if(a===!0)this.pmremVersion=this.pmremVersion+1});Qi.DEFAULT_IMAGE=null;Qi.DEFAULT_MAPPING=300;Qi.DEFAULT_ANISOTROPY=1;let Zi=Qi.prototype;c(Vi.prototype,"images",function(){return this.image},function(a){this.image=a});let cj=Qi.prototype,dj=new Set().constructor,ij=Qi.prototype,jj=new Set().constructor,lj=Object.getPrototypeOf([]).constructor,uj=Float32Array,vj=Float64Array,wj=Uint8Array,xj=0,yj=ce(),zj=new pe,Aj=new pe,Bj=null,Cj=null,Dj=null;Object.setPrototypeOf(mj.prototype,og.prototype);Object.setPrototypeOf(mj,og);let Pj=0,Qj=Object.getPrototypeOf([]).constructor,Rj=Jj.prototype;Object.setPrototypeOf(Rj,og.prototype);Object.setPrototypeOf(Jj,og);Oj(Rj,"alphaTest","_alphaTest");c(Rj,"needsUpdate",void 0,function(a){if(a===!0)this.version=this.version+1});let Wj={clone:Tj,merge:Uj},$j=Jj.prototype,ok=Jj.prototype,pk=_j.prototype,qk=mk.prototype,rk={get:function(){return p(2.5*(this.ior-1)/(this.ior+1),0,1)},set:function(a){this.ior=(1+.4*a)/(1-.4*a)}},tk=nk.prototype;Oj(tk,"anisotropy","_anisotropy");Oj(tk,"clearcoat","_clearcoat");Oj(tk,"diffuseRoughness","_diffuseRoughness");Oj(tk,"iridescence","_iridescence");Oj(tk,"dispersion","_dispersion");Oj(tk,"retroreflectivity","_retroreflectivity");Oj(tk,"sheen","_sheen");Oj(tk,"transmission","_transmission");let sk="MeshPhysicalMaterial: The \"iridescenceThicknessRange\" property has been replaced by \"iridescenceThicknessMinimum\" and \"iridescenceThicknessMaximum\".";c(tk,"iridescenceThicknessRange",function(){warnOnce(sk);return[this.iridescenceThicknessMinimum,this.iridescenceThicknessMaximum]},function(a){warnOnce(sk);this.iridescenceThicknessMinimum=a[0];this.iridescenceThicknessMaximum=a[1]});let yk={},Bk={ShadowMaterial:dk,SpriteMaterial:ck,RawShaderMaterial:Zj,ShaderMaterial:Yj,PointsMaterial:bk,MeshPhysicalMaterial:nk,MeshStandardMaterial:mk,MeshPhongMaterial:kk,MeshToonMaterial:lk,MeshNormalMaterial:jk,MeshLambertMaterial:hk,MeshDepthMaterial:fk,MeshDistanceMaterial:gk,MeshBasicMaterial:ek,MeshMatcapMaterial:ik,LineDashedMaterial:ak,LineBasicMaterial:_j,Material:Jj},Ak=uk;xk(Ak,"createMaterialFromType",function(a){let b=yk[a];if(b===void 0)b=Bk[a];return b===void 0?(warnOnce("MaterialLoader: Unknown material type \""+a+"\". Use .registerMaterial() before starting the deserialization process."),new Jj):new b});xk(Ak,"registerMaterial",function(a,b){yk[a]=b});let Kk=0,Lk=new pe,Mk=new Y,Nk=ce(),Ok=new pe,Pk=new pe,Qk=new pe,Rk=new Y,Sk=new pe(1,0,0),Tk=new pe(0,1,0),Uk=new pe(0,0,1),Vk={type:"added"},Wk={type:"removed"},Xk={type:"childadded",child:null},Yk={type:"childremoved",child:null},Zk=Ck,$k=Zk.prototype.traverse,_k=Zk.prototype.traverseVisible;Zk.DEFAULT_UP=new pe(0,1,0);Zk.DEFAULT_MATRIX_AUTO_UPDATE=!0;Zk.DEFAULT_MATRIX_WORLD_AUTO_UPDATE=!0;let fl=null,gl=null,hl=null,il=null,jl=null,kl=null,ll=null,ml=null,nl=null,pl=bl.prototype,ol=pl.getVertexPosition;b(pl,"copy",function(a,b){return cl(this,a,b)});b(pl,"intersectsFrustum",function(a){return a.intersectsObject(this)});b(pl,"raycast",function(a,b){let h=this.geometry,i=this.material,c=this.matrixWorld;if(i===void 0)return;if(h.boundingSphere===null)h.computeBoundingSphere();if(hl===null){hl=new Ke;gl=new If;il=new pe;fl=ce()}let d=hl;d.copy(h.boundingSphere);d.applyMatrix4(c);let e=a.near,f=gl;f.copy(a.ray).recast(e);if(!d.containsPoint(f.origin)){let b=il;if(f.intersectSphere(d,b)===null)return;let c=a.far-e;if(f.origin.distanceToSquared(b)>c*c)return}let g=fl;g.copy(c).invert();f.copy(a.ray).applyMatrix4(g);if(h.boundingBox!==null)if(!f.intersectsBox(h.boundingBox))return;this._computeIntersections(a,b,f)});let rl=Float32Array,sl=ce(),tl=ce(),ul=[],vl=null,wl=ce(),xl=null,yl=null,zl,Al,Bl=ql.prototype;zl=Bl.setMatrixAt;Al=Bl.getMatrixAt;b(Bl,"copy",function(a,b){cl(this,a,b);this.instanceMatrix.copy(a.instanceMatrix);this.morphTexture=a.morphTexture!==null?a.morphTexture.clone():null;this.instanceColor=a.instanceColor!==null?a.instanceColor.clone():null;this.count=a.count;this.boundingBox=a.boundingBox!==null?a.boundingBox.clone():null;this.boundingSphere=a.boundingSphere!==null?a.boundingSphere.clone():null;return this});b(Bl,"raycast",function(a,b){let c=this.matrixWorld,d=this.count,g=this.material;if(g===void 0)return;if(this.boundingSphere===null)this.computeBoundingSphere();if(yl===null)yl=new Ke;let e=yl;e.copy(this.boundingSphere);e.applyMatrix4(c);if(!a.ray.intersectsSphere(e))return;if(xl===null){xl=Object.create(bl.prototype);xl.isObject3D=!0;xl.isMesh=!0;xl.type="Mesh";xl.morphTargetDictionary=void 0;xl.morphTargetInfluences=void 0;xl.count=1}xl.geometry=this.geometry;xl.material=g;let f=this.getMatrixAt===Al,i=f?this.instanceMatrix.array:void 0;for(let e=0;e<d;++e){if(f)sl.fromArray(i,e*16);else this.getMatrixAt(e,sl);tl.multiplyMatrices(c,sl);xl.matrixWorld=tl;xl.raycast(a,ul);let d=ul.length;for(let a=0;a<d;++a){let c=ul[a];c.instanceId=e;c.object=this;b.push(c)}ul.length=0}});let Fl=Uint16Array,Gl=Int32Array,Hl=Uint32Array,Il=Float32Array,Jl=(a,b)=>a-b,Kl=(a,b)=>a.z-b.z,Ll=(a,b)=>b.z-a.z,Ml=ce(),Nl=new bg(1,1,1),Ol=new Nf,Pl=new Rf,Ql=new Oe,Rl=new Ke,Sl=new pe,Tl=new pe,Ul=new pe,Vl=new pe,Wl={index:0,pool:[],list:[]},Xl=null,Yl=[],_l=Cl.prototype;f(_l,"maxInstanceCount",function(){return this._maxInstanceCount});f(_l,"instanceCount",function(){return this._instanceInfo.length-this._availableInstanceIds.length});f(_l,"unusedVertexCount",function(){return this._maxVertexCount-this._nextVertexStart});f(_l,"unusedIndexCount",function(){return this._maxIndexCount-this._nextIndexStart});e(_l,"raycast",function(a,b){let c=this._instanceInfo,d=this._geometryInfo,e=this.matrixWorld,f=this.geometry;if(Xl===null){let a=Object.create(mj.prototype);a.isBufferGeometry=!0;a.index=null;a.attributes={};a.morphAttributes={};a.morphTargetsRelative=!1;a.groups=[];a.boundingBox=null;a.boundingSphere=null;a.drawRange={start:0,count:1/0};Xl=Object.create(bl.prototype);Xl.isObject3D=!0;Xl.isMesh=!0;Xl.type="Mesh";Xl.geometry=a;Xl.material=null;Xl.matrixWorld=ce();Xl.morphTargetDictionary=void 0;Xl.morphTargetInfluences=void 0;Xl.count=1}let g=Xl.geometry;Xl.material=this.material;g.index=f.index;g.attributes=f.attributes;if(g.boundingBox===null)g.boundingBox=new Oe;if(g.boundingSphere===null)g.boundingSphere=new Ke;let h=c.length;for(let f=0;f<h;++f){let h=c[f];if(!h.visible||!h.active)continue;let i=h.geometryIndex,j=d[i];g.setDrawRange(j.start,j.count);this.getMatrixAt(f,Xl.matrixWorld).premultiply(e);this.getBoundingBoxAt(i,g.boundingBox);this.getBoundingSphereAt(i,g.boundingSphere);Xl.raycast(a,Yl);let k=Yl.length;for(let a=0;a<k;++a){let c=Yl[a];c.object=this;c.batchId=f;b.push(c)}Yl.length=0}Xl.material=null;g.index=null;g.attributes={};g.setDrawRange(0,1/0)});e(_l,"copy",function(a){cl(this,a,void 0);this.geometry=a.geometry.clone();this.perObjectFrustumCulled=a.perObjectFrustumCulled;this.sortObjects=a.sortObjects;this.boundingBox=a.boundingBox!==null?a.boundingBox.clone():null;this.boundingSphere=a.boundingSphere!==null?a.boundingSphere.clone():null;let d=a._geometryInfo,e=d.length,b=[];for(let a=0;a<e;++a){let e=d[a],c=Object.assign({},e);c.boundingBox=e.boundingBox!==null?e.boundingBox.clone():null;c.boundingSphere=e.boundingSphere!==null?e.boundingSphere.clone():null;b.push(c)}this._geometryInfo=b;let f=a._instanceInfo,g=f.length,c=[];for(let a=0;a<g;++a)c.push(Object.assign({},f[a]));this._instanceInfo=c;this._availableInstanceIds=a._availableInstanceIds.slice();this._availableGeometryIds=a._availableGeometryIds.slice();this._nextIndexStart=a._nextIndexStart;this._nextVertexStart=a._nextVertexStart;this._geometryCount=a._geometryCount;this._maxInstanceCount=a._maxInstanceCount;this._maxVertexCount=a._maxVertexCount;this._maxIndexCount=a._maxIndexCount;this._geometryInitialized=a._geometryInitialized;this._multiDrawCounts=a._multiDrawCounts.slice();this._multiDrawStarts=a._multiDrawStarts.slice();this._multiDrawBytesPerElement=a._multiDrawBytesPerElement;this._mergedDrawCounts=a._mergedDrawCounts.slice();this._mergedDrawStarts=a._mergedDrawStarts.slice();this._mergedDrawInstanceCounts=a._mergedDrawInstanceCounts.slice();this._indirectTexture=a._indirectTexture.clone();this._indirectTexture.image.data=this._indirectTexture.image.data.slice();this._matricesTexture=a._matricesTexture.clone();this._matricesTexture.image.data=this._matricesTexture.image.data.slice();if(a._colorsTexture!==null){this._colorsTexture=a._colorsTexture.clone();this._colorsTexture.image.data=this._colorsTexture.image.data.slice()}else this._colorsTexture=null;return this});e(_l,"onBeforeRender",function(a,b,c,d,e){if(a.isWebGPURenderer===!0){if(this._visibilityChanged||this.perObjectFrustumCulled||this.sortObjects)this._indirectTexture.needsUpdate=!0}else this._updateDrawParameters(c,d,e)});e(_l,"onBeforeShadow",function(a,b,c,d,e,f){if(a.isWebGPURenderer!==!0)this._updateDrawParameters(d,e,f)});let cm,dm=new pe,em=new pe,fm=new pe,gm=ce(),hm=new pe,im=new pe,jm=new pe,km=new S,lm=new S,mm=new S,nm=am.prototype;b(nm,"intersectsFrustum",function(a){return a.intersectsSprite(this)});b(nm,"raycast",function(a,b){if(a.camera===null)error("Sprite: \"Raycaster.camera\" needs to be set in order to raycast against sprites.");let c=this.matrixWorld;em.setFromMatrixScale(c);gm.copy(a.camera.matrixWorld);let d=this.modelViewMatrix;d.multiplyMatrices(a.camera.matrixWorldInverse,c);fm.setFromMatrixPosition(d);if(a.camera.isPerspectiveCamera&&this.material.sizeAttenuation===!1)em.multiplyScalar(-fm.z);let l=this.material.rotation,e=l!==0,f=0,g=0;if(e){let a=l;g=Math.cos(a);f=Math.sin(a)}let h=this.center;bm(hm,-.5,-.5,fm,h,em,e,f,g);bm(im,.5,-.5,fm,h,em,e,f,g);bm(jm,.5,.5,fm,h,em,e,f,g);km.set(0,0);lm.set(1,0);mm.set(1,1);let i=a.ray,j=i.intersectTriangle(hm,im,jm,!1,dm);if(j===null){bm(im,-.5,.5,fm,h,em,e,f,g);lm.set(0,1);j=i.intersectTriangle(hm,jm,im,!1,dm);if(j===null)return}let k=i.origin.distanceTo(dm);if(k<a.near||k>a.far)return;b.push({distance:k,point:dm.clone(),uv:uf(dm,hm,im,jm,km,lm,mm,new S),face:null,object:this})});b(nm,"copy",function(a,b){Ek(this,a,b);if(a.center!==void 0)this.center.copy(a.center);this.material=a.material;return this});let qm=null,rm=null,sm=null,tm=null,um=om.prototype;b(um,"copy",function(a,b){Ek(this,a,b);if(a.morphTargetInfluences!==void 0)this.morphTargetInfluences=a.morphTargetInfluences.slice();else this.morphTargetInfluences=void 0;if(a.morphTargetDictionary!==void 0)this.morphTargetDictionary=Object.assign({},a.morphTargetDictionary);else this.morphTargetDictionary=void 0;if(Array.isArray(a.material))this.material=a.material.slice();else this.material=a.material;this.geometry=a.geometry;return this});b(um,"intersectsFrustum",function(a){return a.intersectsObject(this)});b(um,"raycast",function(a,b){let n=this.geometry,c=this.matrixWorld,d=a.params.Points.threshold,o=n.drawRange;if(n.boundingSphere===null)n.computeBoundingSphere();if(sm===null){sm=new Ke;qm=ce();rm=new If;tm=new pe}let e=sm;e.copy(n.boundingSphere);e.applyMatrix4(c);e.radius=e.radius+d;let f=a.ray;if(!f.intersectsSphere(e))return;let g=qm,h=rm,i=tm;g.copy(c).invert();h.copy(f).applyMatrix4(g);let j=this.scale,r=d/((j.x+j.y+j.z)/3),s=r*r,t=n.index,u=n.attributes.position,k=o.start,l=o.count,m=Math.max(0,k);if(t!==null){let d=Math.min(t.count,k+l);for(let e=m;e<d;++e){let d=t.getX(e);i.fromBufferAttribute(u,d);pm(h,i,d,s,c,a,b,this)}}else{let d=Math.min(u.count,k+l);for(let e=m;e<d;++e){i.fromBufferAttribute(u,e);pm(h,i,e,s,c,a,b,this)}}});let ym=new pe,zm=new pe,Am=ce(),Bm=new If,Cm=new Ke,Dm=new pe,Em=new pe,Fm=vm.prototype;b(Fm,"copy",function(a,b){return wm(this,a,b)});b(Fm,"intersectsFrustum",function(a){return a.intersectsObject(this)});b(Fm,"raycast",function(a,b){let k=this.geometry,c=this.matrixWorld,d=a.params.Line.threshold,l=k.drawRange;if(k.boundingSphere===null)k.computeBoundingSphere();Cm.copy(k.boundingSphere);Cm.applyMatrix4(c);Cm.radius=Cm.radius+d;let e=a.ray;if(!e.intersectsSphere(Cm))return;Am.copy(c).invert();Bm.copy(e).applyMatrix4(Am);let f=this.scale,o=d/((f.x+f.y+f.z)/3),p=o*o,g=1;if(this.isLineSegments)g=2;let q=k.index,r=k.attributes.position,h=l.start,i=l.count,j=Math.max(0,h);if(q!==null){let c=Math.min(q.count,h+i),d=c-1;for(let c=j;c<d;c=c+g){let f=xm(this,a,Bm,p,q.getX(c),q.getX(c+1),c);if(f!==void 0)b.push(f)}if(this.isLineLoop){let f=xm(this,a,Bm,p,q.getX(c-1),q.getX(j),c-1);if(f!==void 0)b.push(f)}}else{let c=Math.min(r.count,h+i),d=c-1;for(let c=j;c<d;c=c+g){let d=xm(this,a,Bm,p,c,c+1,c);if(d!==void 0)b.push(d)}if(this.isLineLoop){let d=xm(this,a,Bm,p,c-1,j,c-1);if(d!==void 0)b.push(d)}}});let Im=new pe,Jm=new pe,Lm=new pe,Mm=new pe;b(Km.prototype,"raycast",function(a,b){if(this.levels.length>0){Lm.setFromMatrixPosition(this.matrixWorld);let c=a.ray.origin.distanceTo(Lm);this.getObjectForDistance(c).raycast(a,b)}});let Om=ce(),Pm=new pe,Qm=null,Rm=null,Sm=null,Tm=Nm.prototype;b(Tm,"copy",function(a,b){let d,f;cl(this,a,b);this.bindMode=a.bindMode;let c=this.bindMatrix;(d=a.bindMatrix,c).copy(d);let e=this.bindMatrixInverse;(f=a.bindMatrixInverse,e).copy(f);this.skeleton=a.skeleton;this.boundingBox=a.boundingBox!==null?a.boundingBox.clone():null;this.boundingSphere=a.boundingSphere!==null?a.boundingSphere.clone():null;return this});b(Tm,"raycast",function(a,b){let g=this.material,c=this.matrixWorld;if(g===void 0)return;if(this.boundingSphere===null)this.computeBoundingSphere();if(Qm===null){Qm=new Ke;Rm=ce();Sm=new If}let d=Qm;d.copy(this.boundingSphere);d.applyMatrix4(c);if(!a.ray.intersectsSphere(d))return;let e=Rm,f=Sm;e.copy(c).invert();f.copy(a.ray).applyMatrix4(e);if(this.boundingBox!==null)if(!f.intersectsBox(this.boundingBox))return;this._computeIntersections(a,b,f)});let Wm=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],_m=Xm.prototype;b(_m,"getTangent",function(a,b){let c=a-1e-4,d=a+1e-4;if(c<0)c=0;if(d>1)d=1;let e=this.getPoint(c),f=this.getPoint(d),g=b;if(!b)if(e.isVector2)g=new S;else g=new pe;g.copy(f).sub(e).normalize();return g});b(_m,"getPoint",()=>{warn("Curve: .getPoint() not implemented.")});let qn=new Float64Array(12),rn=new pe,sn=new pe,Zn=0,$n=0,_n=new Int32Array(0),ao=new Float64Array(0),bo=new Float64Array(0),co=new Int32Array(0),eo=new Int32Array(0),fo=new Int32Array(0),go=new Int32Array(0),ho=new Int32Array(0),io=new Uint8Array(0),jo=new Float64Array(64),ko=new Int32Array(8),lo=new Int32Array(192),mo=0,ro=a=>{po(a)},Do={ArcCurve:dn,CatmullRomCurve3:mn,CubicBezierCurve:jn,CubicBezierCurve3:kn,EllipseCurve:cn,LineCurve:en,LineCurve3:fn,QuadraticBezierCurve:gn,QuadraticBezierCurve3:hn,SplineCurve:ln},Uo=mj.prototype.setIndex,Vo=[].constructor,cp=new Float64Array(6),np=new Float64Array(9),wp=new Float64Array(3),Pp=[].constructor,Qp=Bp(0,0),Rp=new Float32Array(0),Sp=new Float64Array(0);b(_p.prototype,"copy",function(a,b){Ek(this,a,b===void 0||b);this.background=a.background!==null?a.background.clone():null;this.environment=a.environment!==null?a.environment.clone():null;this.fog=a.fog!==null?a.fog.clone():null;this.backgroundBlurriness=a.backgroundBlurriness;this.backgroundIntensity=a.backgroundIntensity;this.backgroundRotation.copy(a.backgroundRotation);this.environmentIntensity=a.environmentIntensity;this.environmentRotation.copy(a.environmentRotation);this.overrideMaterial=a.overrideMaterial!==null?a.overrideMaterial.clone():null;this.matrixAutoUpdate=a.matrixAutoUpdate;return this});e(aq.prototype,"copy",function(a,b){return bq(this,a,b)});e(cq.prototype,"copy",function(a,b){bq(this,a,b);this.groundColor.copy(a.groundColor);return this});let gq=new pe,hq=new Y,iq=new pe,jq=dq.prototype;c(jq,"reversedDepth",function(){return this._reversedDepth},void 0);b(jq,"copy",function(a,b){return fq(this,a,b)});b(jq,"clone",function(){return new this.constructor().copy(this)});let lq=null,mq=null,nq=null;b(kq.prototype,"copy",function(a,b){fq(this,a,b);this.fov=a.fov;this.zoom=a.zoom;this.near=a.near;this.far=a.far;this.focus=a.focus;this.aspect=a.aspect;this.view=a.view===null?null:Object.assign({},a.view);this.filmGauge=a.filmGauge;this.filmOffset=a.filmOffset;return this});let pq=ce(),qq=new pe,rq=new pe,uq=tq.prototype;c(uq,"power",function(){return this.intensity*Math.PI},function(a){this.intensity=a/Math.PI});e(uq,"copy",function(a,b){bq(this,a,b);this.distance=a.distance;this.angle=a.angle;this.penumbra=a.penumbra;this.decay=a.decay;this.target=a.target.clone();this.map=a.map;this.shadow=a.shadow.clone();return this});let xq=wq.prototype;c(xq,"power",function(){return this.intensity*4*Math.PI},function(a){this.intensity=a/(4*Math.PI)});e(xq,"copy",function(a,b){bq(this,a,b);this.distance=a.distance;this.decay=a.decay;this.shadow=a.shadow.clone();return this});b(yq.prototype,"copy",function(a,b){fq(this,a,b);this.left=a.left;this.right=a.right;this.top=a.top;this.bottom=a.bottom;this.near=a.near;this.far=a.far;this.zoom=a.zoom;this.view=a.view===null?null:Object.assign({},a.view);return this});e(Aq.prototype,"copy",function(a){bq(this,a,void 0);this.target=a.target.clone();this.shadow=a.shadow.clone();return this});let Dq=Cq.prototype;c(Dq,"power",function(){return this.intensity*this.width*this.height*Math.PI},function(a){this.intensity=a/(this.width*this.height*Math.PI)});e(Dq,"copy",function(a){bq(this,a,void 0);this.width=a.width;this.height=a.height;return this});e(Eq.prototype,"copy",function(a){bq(this,a,void 0);this.sh.copy(a.sh);return this});let Sq=[].constructor,Tq,Uq={},Vq=/^(\/\/)|([a-z]+:(\/\/)?)/i;b(Wq.prototype,"copy",function(a,b){Ek(this,a,b);return a.sourceType!=="buffer"?(warn("Audio: Audio source type cannot be copied."),this):(this.autoplay=a.autoplay,this.buffer=a.buffer,this.detune=a.detune,this.loop=a.loop,this.loopStart=a.loopStart,this.loopEnd=a.loopEnd,this.offset=a.offset,this.duration=a.duration,this.playbackRate=a.playbackRate,this.hasPlaybackControl=a.hasPlaybackControl,this.sourceType=a.sourceType,this.filters=a.filters.slice(),this)});let _q=new pe,ar=new Y,br=new pe,cr=new pe,er=new pe,fr=new Y,gr=new pe,hr=new pe,ir=new pe,kr=fu("alphahash_fragment|alphahash_pars_fragment|alphamap_fragment|alphamap_pars_fragment|alphatest_fragment|alphatest_pars_fragment|aomap_fragment|aomap_pars_fragment|batching_pars_vertex|batching_vertex|begin_vertex|beginnormal_vertex|bsdfs|iridescence_fragment|bumpmap_pars_fragment|clipping_planes_fragment|clipping_planes_pars_fragment|clipping_planes_pars_vertex|clipping_planes_vertex|color_fragment|color_pars_fragment|color_pars_vertex|color_vertex|common|defaultnormal_vertex|displacementmap_pars_vertex|displacementmap_vertex|emissivemap_fragment|emissivemap_pars_fragment|colorspace_fragment|colorspace_pars_fragment|envmap_fragment|envmap_common_pars_fragment|envmap_pars_fragment|envmap_pars_vertex|envmap_physical_pars_fragment|envmap_vertex|fog_vertex|fog_pars_vertex|fog_fragment|fog_pars_fragment|gradientmap_pars_fragment|lightmap_pars_fragment|lights_lambert_fragment|lights_lambert_pars_fragment|lights_pars_begin|lights_toon_fragment|lights_toon_pars_fragment|lights_phong_fragment|lights_phong_pars_fragment|lights_physical_fragment|lights_physical_pars_fragment|lights_fragment_begin|lights_fragment_maps|lights_fragment_end|lightprobes_pars_fragment|logdepthbuf_fragment|logdepthbuf_pars_fragment|logdepthbuf_pars_vertex|logdepthbuf_vertex|map_fragment|map_pars_fragment|map_particle_fragment|map_particle_pars_fragment|metalnessmap_fragment|metalnessmap_pars_fragment|morphinstance_vertex|morphcolor_vertex|morphnormal_vertex|morphtarget_pars_vertex|morphtarget_vertex|normal_fragment_begin|normal_fragment_maps|normal_pars_fragment|normal_pars_vertex|normal_vertex|normalmap_pars_fragment|clearcoat_normal_fragment_begin|clearcoat_normal_fragment_maps|clearcoat_pars_fragment|iridescence_pars_fragment|opaque_fragment|packing|premultiplied_alpha_fragment|project_vertex|dithering_fragment|dithering_pars_fragment|roughnessmap_fragment|roughnessmap_pars_fragment|shadowmap_pars_fragment|shadowmap_pars_vertex|shadowmap_vertex|shadowmask_pars_fragment|skinbase_vertex|skinning_pars_vertex|skinning_vertex|skinnormal_vertex|specularmap_fragment|specularmap_pars_fragment|tonemapping_fragment|tonemapping_pars_fragment|transmission_fragment|transmission_pars_fragment|uv_pars_fragment|uv_pars_vertex|uv_vertex|worldpos_vertex|background_vert|background_frag|backgroundCube_vert|backgroundCube_frag|cube_vert|cube_frag|depth_vert|depth_frag|distance_vert|distance_frag|equirect_vert|equirect_frag|linedashed_vert|linedashed_frag|meshbasic_vert|meshbasic_frag|meshlambert_vert|meshlambert_frag|meshmatcap_vert|meshmatcap_frag|meshnormal_vert|meshnormal_frag|meshphong_vert|meshphong_frag|meshphysical_vert|meshphysical_frag|meshtoon_vert|meshtoon_frag|points_vert|points_frag|shadow_vert|shadow_frag|sprite_vert|sprite_frag",`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif~#ifdef USE_ALPHAHASH
	const float ALPHA_HASH_SCALE = 0.05;
	float hash2D( vec2 value ) {
		return fract( 1.0e4 * sin( 17.0 * value.x + 0.1 * value.y ) * ( 0.1 + abs( sin( 13.0 * value.y + value.x ) ) ) );
	}
	float hash3D( vec3 value ) {
		return hash2D( vec2( hash2D( value.xy ), value.z ) );
	}
	float getAlphaHashThreshold( vec3 position ) {
		float maxDeriv = max(
			length( dFdx( position.xyz ) ),
			length( dFdy( position.xyz ) )
		);
		float pixScale = 1.0 / ( ALPHA_HASH_SCALE * maxDeriv );
		vec2 pixScales = vec2(
			exp2( floor( log2( pixScale ) ) ),
			exp2( ceil( log2( pixScale ) ) )
		);
		vec2 alpha = vec2(
			hash3D( floor( pixScales.x * position.xyz ) ),
			hash3D( floor( pixScales.y * position.xyz ) )
		);
		float lerpFactor = fract( log2( pixScale ) );
		float x = ( 1.0 - lerpFactor ) * alpha.x + lerpFactor * alpha.y;
		float a = min( lerpFactor, 1.0 - lerpFactor );
		vec3 cases = vec3(
			x * x / ( 2.0 * a * ( 1.0 - a ) ),
			( x - 0.5 * a ) / ( 1.0 - a ),
			1.0 - ( ( 1.0 - x ) * ( 1.0 - x ) / ( 2.0 * a * ( 1.0 - a ) ) )
		);
		float threshold = ( x < ( 1.0 - a ) )
			? ( ( x < a ) ? cases.x : cases.y )
			: cases.z;
		return clamp( threshold , 1.0e-6, 1.0 );
	}
#endif~#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif~#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif~#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif~#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif~#ifdef USE_AOMAP
	float ambientOcclusion = ( texture2D( aoMap, vAoMapUv ).r - 1.0 ) * aoMapIntensity + 1.0;
	reflectedLight.indirectDiffuse *= ambientOcclusion;
	#if defined( USE_CLEARCOAT ) 
		clearcoatSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_SHEEN ) 
		sheenSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_ENVMAP ) && defined( STANDARD )
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		reflectedLight.indirectSpecular *= computeSpecularOcclusion( dotNV, ambientOcclusion, material.roughness );
	#endif
#endif~#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif~#ifdef USE_BATCHING
	#if ! defined( GL_ANGLE_multi_draw )
	#define gl_DrawID _gl_DrawID
	uniform int _gl_DrawID;
	#endif
	uniform highp sampler2D batchingTexture;
	uniform highp usampler2D batchingIdTexture;
	mat4 getBatchingMatrix( const in float i ) {
		int size = textureSize( batchingTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( batchingTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( batchingTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( batchingTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( batchingTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
	float getIndirectIndex( const in int i ) {
		int size = textureSize( batchingIdTexture, 0 ).x;
		int x = i % size;
		int y = i / size;
		return float( texelFetch( batchingIdTexture, ivec2( x, y ), 0 ).r );
	}
#endif
#ifdef USE_BATCHING_COLOR
	uniform sampler2D batchingColorTexture;
	vec4 getBatchingColor( const in float i ) {
		int size = textureSize( batchingColorTexture, 0 ).x;
		int j = int( i );
		int x = j % size;
		int y = j / size;
		return texelFetch( batchingColorTexture, ivec2( x, y ), 0 );
	}
#endif~#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif~vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif~vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif~float G_BlinnPhong_Implicit( ) {
	return 0.25;
}
float D_BlinnPhong( const in float shininess, const in float dotNH ) {
	return RECIPROCAL_PI * ( shininess * 0.5 + 1.0 ) * pow( dotNH, shininess );
}
vec3 BRDF_BlinnPhong( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 specularColor, const in float shininess ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( specularColor, 1.0, dotVH );
	float G = G_BlinnPhong_Implicit( );
	float D = D_BlinnPhong( shininess, dotNH );
	return F * ( G * D );
} // validated~#ifdef USE_IRIDESCENCE
	const mat3 XYZ_TO_REC709 = mat3(
		 3.2404542, -0.9692660,  0.0556434,
		-1.5371385,  1.8760108, -0.2040259,
		-0.4985314,  0.0415560,  1.0572252
	);
	vec3 Fresnel0ToIor( vec3 fresnel0 ) {
		vec3 sqrtF0 = sqrt( fresnel0 );
		return ( vec3( 1.0 ) + sqrtF0 ) / ( vec3( 1.0 ) - sqrtF0 );
	}
	vec3 IorToFresnel0( vec3 transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - vec3( incidentIor ) ) / ( transmittedIor + vec3( incidentIor ) ) );
	}
	float IorToFresnel0( float transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - incidentIor ) / ( transmittedIor + incidentIor ));
	}
	vec3 evalSensitivity( float OPD, vec3 shift ) {
		float phase = 2.0 * PI * OPD * 1.0e-9;
		vec3 val = vec3( 5.4856e-13, 4.4201e-13, 5.2481e-13 );
		vec3 pos = vec3( 1.6810e+06, 1.7953e+06, 2.2084e+06 );
		vec3 var = vec3( 4.3278e+09, 9.3046e+09, 6.6121e+09 );
		vec3 xyz = val * sqrt( 2.0 * PI * var ) * cos( pos * phase + shift ) * exp( - pow2( phase ) * var );
		xyz.x += 9.7470e-14 * sqrt( 2.0 * PI * 4.5282e+09 ) * cos( 2.2399e+06 * phase + shift[ 0 ] ) * exp( - 4.5282e+09 * pow2( phase ) );
		xyz /= 1.0685e-7;
		vec3 rgb = XYZ_TO_REC709 * xyz;
		return rgb;
	}
	vec3 evalIridescence( float outsideIOR, float eta2, float cosTheta1, float thinFilmThickness, vec3 baseF0 ) {
		vec3 I;
		float iridescenceIOR = mix( outsideIOR, eta2, smoothstep( 0.0, 0.03, thinFilmThickness ) );
		float sinTheta2Sq = pow2( outsideIOR / iridescenceIOR ) * ( 1.0 - pow2( cosTheta1 ) );
		float cosTheta2Sq = 1.0 - sinTheta2Sq;
		if ( cosTheta2Sq < 0.0 ) {
			return vec3( 1.0 );
		}
		float cosTheta2 = sqrt( cosTheta2Sq );
		float R0 = IorToFresnel0( iridescenceIOR, outsideIOR );
		float R12 = F_Schlick( R0, 1.0, cosTheta1 );
		float T121 = 1.0 - R12;
		float phi12 = 0.0;
		if ( iridescenceIOR < outsideIOR ) phi12 = PI;
		float phi21 = PI - phi12;
		vec3 baseIOR = Fresnel0ToIor( clamp( baseF0, 0.0, 0.9999 ) );		vec3 R1 = IorToFresnel0( baseIOR, iridescenceIOR );
		vec3 R23 = F_Schlick( R1, 1.0, cosTheta2 );
		vec3 phi23 = vec3( 0.0 );
		if ( baseIOR[ 0 ] < iridescenceIOR ) phi23[ 0 ] = PI;
		if ( baseIOR[ 1 ] < iridescenceIOR ) phi23[ 1 ] = PI;
		if ( baseIOR[ 2 ] < iridescenceIOR ) phi23[ 2 ] = PI;
		float OPD = 2.0 * iridescenceIOR * thinFilmThickness * cosTheta2;
		vec3 phi = vec3( phi21 ) + phi23;
		vec3 R123 = clamp( R12 * R23, 1e-5, 0.9999 );
		vec3 r123 = sqrt( R123 );
		vec3 Rs = pow2( T121 ) * R23 / ( vec3( 1.0 ) - R123 );
		vec3 C0 = R12 + Rs;
		I = C0;
		vec3 Cm = Rs - T121;
		for ( int m = 1; m <= 2; ++ m ) {
			Cm *= r123;
			vec3 Sm = 2.0 * evalSensitivity( float( m ) * OPD, float( m ) * phi );
			I += Cm * Sm;
		}
		return max( I, vec3( 0.0 ) );
	}
#endif~#ifdef USE_BUMPMAP
	uniform sampler2D bumpMap;
	uniform float bumpScale;
	vec2 dHdxy_fwd() {
		vec2 dSTdx = dFdx( vBumpMapUv );
		vec2 dSTdy = dFdy( vBumpMapUv );
		float Hll = bumpScale * texture2D( bumpMap, vBumpMapUv ).x;
		float dBx = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdx ).x - Hll;
		float dBy = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdy ).x - Hll;
		return vec2( dBx, dBy );
	}
	vec3 perturbNormalArb( vec3 surf_pos, vec3 surf_norm, vec2 dHdxy, float faceDirection ) {
		vec3 vSigmaX = normalize( dFdx( surf_pos.xyz ) );
		vec3 vSigmaY = normalize( dFdy( surf_pos.xyz ) );
		vec3 vN = surf_norm;
		vec3 R1 = cross( vSigmaY, vN );
		vec3 R2 = cross( vN, vSigmaX );
		float fDet = dot( vSigmaX, R1 ) * faceDirection;
		vec3 vGrad = sign( fDet ) * ( dHdxy.x * R1 + dHdxy.y * R2 );
		return normalize( abs( fDet ) * surf_norm - vGrad );
	}
#endif~#if NUM_CLIPPING_PLANES > 0
	vec4 plane;
	#ifdef ALPHA_TO_COVERAGE
		float distanceToPlane, distanceGradient;
		float clipOpacity = 1.0;
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
			distanceGradient = fwidth( distanceToPlane ) / 2.0;
			clipOpacity *= smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			if ( clipOpacity == 0.0 ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			float unionClipOpacity = 1.0;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
				distanceGradient = fwidth( distanceToPlane ) / 2.0;
				unionClipOpacity *= 1.0 - smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			}
			#pragma unroll_loop_end
			clipOpacity *= 1.0 - unionClipOpacity;
		#endif
		diffuseColor.a *= clipOpacity;
		if ( diffuseColor.a == 0.0 ) discard;
	#else
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			if ( dot( vClipPosition, plane.xyz ) > plane.w ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			bool clipped = true;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				clipped = ( dot( vClipPosition, plane.xyz ) > plane.w ) && clipped;
			}
			#pragma unroll_loop_end
			if ( clipped ) discard;
		#endif
	#endif
#endif~#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif~#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif~#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif~#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#endif~#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#endif~#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec4 vColor;
#endif~#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	vColor = vec4( 1.0 );
#endif
#ifdef USE_COLOR_ALPHA
	vColor *= color;
#elif defined( USE_COLOR )
	vColor.rgb *= color;
#endif
#ifdef USE_INSTANCING_COLOR
	vColor.rgb *= instanceColor.rgb;
#endif
#ifdef USE_BATCHING_COLOR
	vColor *= getBatchingColor( getIndirectIndex( gl_DrawID ) );
#endif~#define PI 3.141592653589793
#define PI2 6.283185307179586
#define PI_HALF 1.5707963267948966
#define RECIPROCAL_PI 0.3183098861837907
#define RECIPROCAL_PI2 0.15915494309189535
#define EPSILON 1e-6
#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
#define whiteComplement( a ) ( 1.0 - saturate( a ) )
float pow2( const in float x ) { return x*x; }
vec3 pow2( const in vec3 x ) { return x*x; }
float pow3( const in float x ) { return x*x*x; }
float pow4( const in float x ) { float x2 = x*x; return x2*x2; }
float max3( const in vec3 v ) { return max( max( v.x, v.y ), v.z ); }
float average( const in vec3 v ) { return dot( v, vec3( 0.3333333 ) ); }
highp float rand( const in vec2 uv ) {
	const highp float a = 12.9898, b = 78.233, c = 43758.5453;
	highp float dt = dot( uv.xy, vec2( a,b ) ), sn = mod( dt, PI );
	return fract( sin( sn ) * c );
}
#ifdef HIGH_PRECISION
	float precisionSafeLength( vec3 v ) { return length( v ); }
#else
	float precisionSafeLength( vec3 v ) {
		float maxComponent = max3( abs( v ) );
		return length( v / maxComponent ) * maxComponent;
	}
#endif
struct IncidentLight {
	vec3 color;
	vec3 direction;
	bool visible;
};
struct ReflectedLight {
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 indirectDiffuse;
	vec3 indirectSpecular;
};
#ifdef USE_ALPHAHASH
	varying vec3 vPosition;
#endif
vec3 transformDirection( in vec3 dir, in mat4 matrix ) {
	return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );
}
#define inverseTransformDirection transformDirectionByInverseViewMatrix
vec3 transformNormalByInverseViewMatrix( in vec3 normal, in mat4 viewMatrix ) {
	return normalize( ( vec4( normal, 0.0 ) * viewMatrix ).xyz );
}
vec3 transformDirectionByInverseViewMatrix( in vec3 dir, in mat4 viewMatrix ) {
	return normalize( ( vec4( dir, 0.0 ) * viewMatrix ).xyz );
}
bool isPerspectiveMatrix( mat4 m ) {
	return m[ 2 ][ 3 ] == - 1.0;
}
vec2 equirectUv( in vec3 dir ) {
	float u = atan( dir.z, dir.x ) * RECIPROCAL_PI2 + 0.5;
	float v = asin( clamp( dir.y, - 1.0, 1.0 ) ) * RECIPROCAL_PI + 0.5;
	return vec2( u, v );
}
vec3 BRDF_Lambert( const in vec3 diffuseColor ) {
	return RECIPROCAL_PI * diffuseColor;
}
vec3 F_Schlick( const in vec3 f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
}
float F_Schlick( const in float f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
} // validated~vec3 transformedNormal = objectNormal;
#ifdef USE_TANGENT
	vec3 transformedTangent = objectTangent;
#endif
#ifdef USE_BATCHING
	mat3 bm = mat3( batchingMatrix );
	transformedNormal /= vec3( dot( bm[ 0 ], bm[ 0 ] ), dot( bm[ 1 ], bm[ 1 ] ), dot( bm[ 2 ], bm[ 2 ] ) );
	transformedNormal = bm * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = bm * transformedTangent;
	#endif
#endif
#ifdef USE_INSTANCING
	mat3 im = mat3( instanceMatrix );
	transformedNormal /= vec3( dot( im[ 0 ], im[ 0 ] ), dot( im[ 1 ], im[ 1 ] ), dot( im[ 2 ], im[ 2 ] ) );
	transformedNormal = im * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = im * transformedTangent;
	#endif
#endif
transformedNormal = normalMatrix * transformedNormal;
#ifdef FLIP_SIDED
	transformedNormal = - transformedNormal;
#endif
#ifdef USE_TANGENT
	transformedTangent = ( modelViewMatrix * vec4( transformedTangent, 0.0 ) ).xyz;
#endif~#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif~#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif~#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif~#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif~gl_FragColor = linearToOutputTexel( gl_FragColor );~vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}~#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vec3 cameraToFrag;
		if ( isOrthographic ) {
			cameraToFrag = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToFrag = normalize( vWorldPosition - cameraPosition );
		}
		vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vec3 reflectVec = reflect( cameraToFrag, worldNormal );
		#else
			vec3 reflectVec = refract( cameraToFrag, worldNormal, refractionRatio );
		#endif
	#else
		vec3 reflectVec = vReflect;
	#endif
	#ifdef ENVMAP_TYPE_CUBE
		vec4 envColor = textureCube( envMap, envMapRotation * reflectVec );
		#ifdef ENVMAP_BLENDING_MULTIPLY
			outgoingLight = mix( outgoingLight, outgoingLight * envColor.xyz, specularStrength * reflectivity );
		#elif defined( ENVMAP_BLENDING_MIX )
			outgoingLight = mix( outgoingLight, envColor.xyz, specularStrength * reflectivity );
		#elif defined( ENVMAP_BLENDING_ADD )
			outgoingLight += envColor.xyz * specularStrength * reflectivity;
		#endif
	#endif
#endif~#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform mat3 envMapRotation;
	uniform samplerCube envMap;
	#ifdef ENVMAP_TYPE_PMREM
		float roughnessToMip( const in float roughness ) {
			float r = clamp( roughness, 0.0, 1.0 );
			return ENVMAP_MAX_LOD * r * ( 2.0 - r );
		}
	#endif
#endif~#ifdef USE_ENVMAP
	uniform float reflectivity;
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		varying vec3 vWorldPosition;
		uniform float refractionRatio;
	#else
		varying vec3 vReflect;
	#endif
#endif~#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif~#ifdef USE_ENVMAP
	vec3 getIBLIrradiance( const in vec3 normal ) {
		#ifdef ENVMAP_TYPE_PMREM
			vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
			vec4 envMapColor = textureLod( envMap, envMapRotation * worldNormal, ENVMAP_MAX_LOD );
			return PI * envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	vec3 getIBLRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
		#ifdef ENVMAP_TYPE_PMREM
			vec3 reflectVec = reflect( - viewDir, normal );
			reflectVec = normalize( mix( reflectVec, normal, pow4( roughness ) ) );
			reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix );
			vec4 envMapColor = textureLod( envMap, envMapRotation * reflectVec, roughnessToMip( roughness ) );
			return envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	#ifdef USE_RETROREFLECTION
		vec3 getIBLRetroRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
			#ifdef ENVMAP_TYPE_PMREM
				vec3 retroVec = normalize( mix( viewDir, normal, pow4( roughness ) ) );
				retroVec = transformDirectionByInverseViewMatrix( retroVec, viewMatrix );
				vec4 envMapColor = textureLod( envMap, envMapRotation * retroVec, roughnessToMip( roughness ) );
				return envMapColor.rgb * envMapIntensity;
			#else
				return vec3( 0.0 );
			#endif
		}
	#endif
	#ifdef USE_ANISOTROPY
		vec3 getIBLAnisotropyRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
			#ifdef ENVMAP_TYPE_PMREM
				vec3 bentNormal = cross( bitangent, viewDir );
				bentNormal = normalize( cross( bentNormal, bitangent ) );
				bentNormal = normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
				return getIBLRadiance( viewDir, bentNormal, roughness );
			#else
				return vec3( 0.0 );
			#endif
		}
		#ifdef USE_RETROREFLECTION
			vec3 getIBLAnisotropyRetroRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
				#ifdef ENVMAP_TYPE_PMREM
					vec3 bentNormal = cross( bitangent, viewDir );
					bentNormal = normalize( cross( bentNormal, bitangent ) );
					bentNormal = normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
					return getIBLRetroRadiance( viewDir, bentNormal, roughness );
				#else
					return vec3( 0.0 );
				#endif
			}
		#endif
	#endif
#endif~#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vWorldPosition = worldPosition.xyz;
	#else
		vec3 cameraToVertex;
		if ( isOrthographic ) {
			cameraToVertex = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToVertex = normalize( worldPosition.xyz - cameraPosition );
		}
		vec3 worldNormal = transformNormalByInverseViewMatrix( transformedNormal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vReflect = reflect( cameraToVertex, worldNormal );
		#else
			vReflect = refract( cameraToVertex, worldNormal, refractionRatio );
		#endif
	#endif
#endif~#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif~#ifdef USE_FOG
	varying float vFogDepth;
#endif~#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif~#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif~#ifdef USE_GRADIENTMAP
	uniform sampler2D gradientMap;
#endif
vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
	float dotNL = dot( normal, lightDirection );
	vec2 coord = vec2( dotNL * 0.5 + 0.5, 0.0 );
	#ifdef USE_GRADIENTMAP
		return vec3( texture2D( gradientMap, coord ).r );
	#else
		vec2 fw = fwidth( coord ) * 0.5;
		return mix( vec3( 0.7 ), vec3( 1.0 ), smoothstep( 0.7 - fw.x, 0.7 + fw.x, coord.x ) );
	#endif
}~#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif~LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;~varying vec3 vViewPosition;
struct LambertMaterial {
	vec3 diffuseColor;
	float specularStrength;
};
void RE_Direct_Lambert( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Lambert( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Lambert
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert~uniform bool receiveShadow;
uniform vec3 ambientLightColor;
#if defined( USE_LIGHT_PROBES )
	uniform vec3 lightProbe[ 9 ];
#endif
vec3 shGetIrradianceAt( in vec3 normal, in vec3 shCoefficients[ 9 ] ) {
	float x = normal.x, y = normal.y, z = normal.z;
	vec3 result = shCoefficients[ 0 ] * 0.886227;
	result += shCoefficients[ 1 ] * 2.0 * 0.511664 * y;
	result += shCoefficients[ 2 ] * 2.0 * 0.511664 * z;
	result += shCoefficients[ 3 ] * 2.0 * 0.511664 * x;
	result += shCoefficients[ 4 ] * 2.0 * 0.429043 * x * y;
	result += shCoefficients[ 5 ] * 2.0 * 0.429043 * y * z;
	result += shCoefficients[ 6 ] * ( 0.743125 * z * z - 0.247708 );
	result += shCoefficients[ 7 ] * 2.0 * 0.429043 * x * z;
	result += shCoefficients[ 8 ] * 0.429043 * ( x * x - y * y );
	return result;
}
vec3 getLightProbeIrradiance( const in vec3 lightProbe[ 9 ], const in vec3 normal ) {
	vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
	vec3 irradiance = shGetIrradianceAt( worldNormal, lightProbe );
	return irradiance;
}
vec3 getAmbientLightIrradiance( const in vec3 ambientLightColor ) {
	vec3 irradiance = ambientLightColor;
	return irradiance;
}
float getDistanceAttenuation( const in float lightDistance, const in float cutoffDistance, const in float decayExponent ) {
	float distanceFalloff = 1.0 / max( pow( lightDistance, decayExponent ), 0.01 );
	if ( cutoffDistance > 0.0 ) {
		distanceFalloff *= pow2( saturate( 1.0 - pow4( lightDistance / cutoffDistance ) ) );
	}
	return distanceFalloff;
}
float getSpotAttenuation( const in float coneCosine, const in float penumbraCosine, const in float angleCosine ) {
	return smoothstep( coneCosine, penumbraCosine, angleCosine );
}
#if NUM_SUN_LIGHTS > 0
	struct SunLight {
		vec3 direction;
		vec3 color;
	};
	uniform SunLight sunLights[ NUM_SUN_LIGHTS ];
	void getSunLightInfo( const in SunLight sunLight, out IncidentLight light ) {
		light.color = sunLight.color;
		light.direction = sunLight.direction;
		light.visible = true;
	}
#endif
#if NUM_DIR_LIGHTS > 0
	struct DirectionalLight {
		vec3 direction;
		vec3 color;
	};
	uniform DirectionalLight directionalLights[ NUM_DIR_LIGHTS ];
	void getDirectionalLightInfo( const in DirectionalLight directionalLight, out IncidentLight light ) {
		light.color = directionalLight.color;
		light.direction = directionalLight.direction;
		light.visible = true;
	}
#endif
#if NUM_POINT_LIGHTS > 0
	struct PointLight {
		vec3 position;
		vec3 color;
		float distance;
		float decay;
	};
	uniform PointLight pointLights[ NUM_POINT_LIGHTS ];
	void getPointLightInfo( const in PointLight pointLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = pointLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float lightDistance = length( lVector );
		light.color = pointLight.color;
		light.color *= getDistanceAttenuation( lightDistance, pointLight.distance, pointLight.decay );
		light.visible = ( light.color != vec3( 0.0 ) );
	}
#endif
#if NUM_SPOT_LIGHTS > 0
	struct SpotLight {
		vec3 position;
		vec3 direction;
		vec3 color;
		float distance;
		float decay;
		float coneCos;
		float penumbraCos;
	};
	uniform SpotLight spotLights[ NUM_SPOT_LIGHTS ];
	void getSpotLightInfo( const in SpotLight spotLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = spotLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float angleCos = dot( light.direction, spotLight.direction );
		float spotAttenuation = getSpotAttenuation( spotLight.coneCos, spotLight.penumbraCos, angleCos );
		if ( spotAttenuation > 0.0 ) {
			float lightDistance = length( lVector );
			light.color = spotLight.color * spotAttenuation;
			light.color *= getDistanceAttenuation( lightDistance, spotLight.distance, spotLight.decay );
			light.visible = ( light.color != vec3( 0.0 ) );
		} else {
			light.color = vec3( 0.0 );
			light.visible = false;
		}
	}
#endif
#if NUM_RECT_AREA_LIGHTS > 0
	struct RectAreaLight {
		vec3 color;
		vec3 position;
		vec3 halfWidth;
		vec3 halfHeight;
	};
	uniform sampler2D ltc_1;	uniform sampler2D ltc_2;
	uniform RectAreaLight rectAreaLights[ NUM_RECT_AREA_LIGHTS ];
#endif
#if NUM_HEMI_LIGHTS > 0
	struct HemisphereLight {
		vec3 direction;
		vec3 skyColor;
		vec3 groundColor;
	};
	uniform HemisphereLight hemisphereLights[ NUM_HEMI_LIGHTS ];
	vec3 getHemisphereLightIrradiance( const in HemisphereLight hemiLight, const in vec3 normal ) {
		float dotNL = dot( normal, hemiLight.direction );
		float hemiDiffuseWeight = 0.5 * dotNL + 0.5;
		vec3 irradiance = mix( hemiLight.groundColor, hemiLight.skyColor, hemiDiffuseWeight );
		return irradiance;
	}
#endif
#include <lightprobes_pars_fragment>~ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;~varying vec3 vViewPosition;
struct ToonMaterial {
	vec3 diffuseColor;
};
void RE_Direct_Toon( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 irradiance = getGradientIrradiance( geometryNormal, directLight.direction ) * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Toon( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Toon
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon~BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;~varying vec3 vViewPosition;
struct BlinnPhongMaterial {
	vec3 diffuseColor;
	vec3 specularColor;
	float specularShininess;
	float specularStrength;
};
void RE_Direct_BlinnPhong( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
	reflectedLight.directSpecular += irradiance * BRDF_BlinnPhong( directLight.direction, geometryViewDir, geometryNormal, material.specularColor, material.specularShininess ) * material.specularStrength;
}
void RE_IndirectDiffuse_BlinnPhong( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_BlinnPhong
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong~PhysicalMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.diffuseContribution = diffuseColor.rgb * ( 1.0 - metalnessFactor );
material.metalness = metalnessFactor;
vec3 dxy = max( abs( dFdx( nonPerturbedNormal ) ), abs( dFdy( nonPerturbedNormal ) ) );
float geometryRoughness = max( max( dxy.x, dxy.y ), dxy.z );
material.roughness = max( roughnessFactor, 0.045 );
material.roughness += geometryRoughness;
material.roughness = min( material.roughness, 1.0 );
#ifdef USE_DIFFUSE_ROUGHNESS
	float diffuseRoughnessFactor = diffuseRoughness;
	#ifdef USE_DIFFUSE_ROUGHNESSMAP
		diffuseRoughnessFactor *= texture2D( diffuseRoughnessMap, vDiffuseRoughnessMapUv ).r;
	#endif
	material.diffuseRoughness = saturate( diffuseRoughnessFactor );
#endif
#ifdef IOR
	material.ior = ior;
	#ifdef USE_SPECULAR
		float specularIntensityFactor = specularIntensity;
		vec3 specularColorFactor = specularColor;
		#ifdef USE_SPECULAR_COLORMAP
			specularColorFactor *= texture2D( specularColorMap, vSpecularColorMapUv ).rgb;
		#endif
		#ifdef USE_SPECULAR_INTENSITYMAP
			specularIntensityFactor *= texture2D( specularIntensityMap, vSpecularIntensityMapUv ).a;
		#endif
		material.specularF90 = mix( specularIntensityFactor, 1.0, metalnessFactor );
	#else
		float specularIntensityFactor = 1.0;
		vec3 specularColorFactor = vec3( 1.0 );
		material.specularF90 = 1.0;
	#endif
	material.specularColor = min( pow2( ( material.ior - 1.0 ) / ( material.ior + 1.0 ) ) * specularColorFactor, vec3( 1.0 ) ) * specularIntensityFactor;
	material.specularColorBlended = mix( material.specularColor, diffuseColor.rgb, metalnessFactor );
#else
	material.specularColor = vec3( 0.04 );
	material.specularColorBlended = mix( material.specularColor, diffuseColor.rgb, metalnessFactor );
	material.specularF90 = 1.0;
#endif
#ifdef USE_CLEARCOAT
	material.clearcoat = clearcoat;
	material.clearcoatRoughness = clearcoatRoughness;
	material.clearcoatF0 = vec3( 0.04 );
	material.clearcoatF90 = 1.0;
	#ifdef USE_CLEARCOATMAP
		material.clearcoat *= texture2D( clearcoatMap, vClearcoatMapUv ).x;
	#endif
	#ifdef USE_CLEARCOAT_ROUGHNESSMAP
		material.clearcoatRoughness *= texture2D( clearcoatRoughnessMap, vClearcoatRoughnessMapUv ).y;
	#endif
	material.clearcoat = saturate( material.clearcoat );	material.clearcoatRoughness = max( material.clearcoatRoughness, 0.045 );
	material.clearcoatRoughness += geometryRoughness;
	material.clearcoatRoughness = min( material.clearcoatRoughness, 1.0 );
#endif
#ifdef USE_DISPERSION
	material.dispersion = dispersion;
#endif
#ifdef USE_RETROREFLECTION
	material.retroreflectivity = retroreflectivity;
#endif
#ifdef USE_IRIDESCENCE
	material.iridescence = iridescence;
	material.iridescenceIOR = iridescenceIOR;
	#ifdef USE_IRIDESCENCEMAP
		material.iridescence *= texture2D( iridescenceMap, vIridescenceMapUv ).r;
	#endif
	#ifdef USE_IRIDESCENCE_THICKNESSMAP
		material.iridescenceThickness = (iridescenceThicknessMaximum - iridescenceThicknessMinimum) * texture2D( iridescenceThicknessMap, vIridescenceThicknessMapUv ).g + iridescenceThicknessMinimum;
	#else
		material.iridescenceThickness = iridescenceThicknessMaximum;
	#endif
#endif
#ifdef USE_SHEEN
	material.sheenColor = sheenColor;
	#ifdef USE_SHEEN_COLORMAP
		material.sheenColor *= texture2D( sheenColorMap, vSheenColorMapUv ).rgb;
	#endif
	material.sheenRoughness = clamp( sheenRoughness, 0.0001, 1.0 );
	#ifdef USE_SHEEN_ROUGHNESSMAP
		material.sheenRoughness *= texture2D( sheenRoughnessMap, vSheenRoughnessMapUv ).a;
	#endif
#endif
#ifdef USE_ANISOTROPY
	#ifdef USE_ANISOTROPYMAP
		mat2 anisotropyMat = mat2( anisotropyVector.x, anisotropyVector.y, - anisotropyVector.y, anisotropyVector.x );
		vec3 anisotropyPolar = texture2D( anisotropyMap, vAnisotropyMapUv ).rgb;
		vec2 anisotropyV = anisotropyMat * normalize( 2.0 * anisotropyPolar.rg - vec2( 1.0 ) ) * anisotropyPolar.b;
	#else
		vec2 anisotropyV = anisotropyVector;
	#endif
	material.anisotropy = length( anisotropyV );
	if( material.anisotropy == 0.0 ) {
		anisotropyV = vec2( 1.0, 0.0 );
	} else {
		anisotropyV /= material.anisotropy;
		material.anisotropy = saturate( material.anisotropy );
	}
	material.alphaT = mix( pow2( material.roughness ), 1.0, pow2( material.anisotropy ) );
	material.anisotropyT = tbn[ 0 ] * anisotropyV.x + tbn[ 1 ] * anisotropyV.y;
	material.anisotropyB = tbn[ 1 ] * anisotropyV.x - tbn[ 0 ] * anisotropyV.y;
#endif~uniform sampler2D dfgLUT;
struct PhysicalMaterial {
	vec3 diffuseColor;
	vec3 diffuseContribution;
	vec3 specularColor;
	vec3 specularColorBlended;
	float roughness;
	float metalness;
	float specularF90;
	float dispersion;
	vec2 dfg;
	vec3 multiScatteringCompensation;
	#ifdef USE_DIFFUSE_ROUGHNESS
		float diffuseRoughness;
	#endif
	#ifdef USE_RETROREFLECTION
		float retroreflectivity;
	#endif
	#ifdef USE_CLEARCOAT
		float clearcoat;
		float clearcoatRoughness;
		vec3 clearcoatF0;
		float clearcoatF90;
	#endif
	#ifdef USE_IRIDESCENCE
		float iridescence;
		float iridescenceIOR;
		float iridescenceThickness;
		vec3 iridescenceFresnel;
		vec3 iridescenceF0Dielectric;
		vec3 iridescenceF0Metallic;
	#endif
	#ifdef USE_SHEEN
		vec3 sheenColor;
		float sheenRoughness;
	#endif
	#ifdef IOR
		float ior;
	#endif
	#ifdef USE_TRANSMISSION
		float transmission;
		float transmissionAlpha;
		float thickness;
		float attenuationDistance;
		vec3 attenuationColor;
	#endif
	#ifdef USE_ANISOTROPY
		float anisotropy;
		float alphaT;
		vec3 anisotropyT;
		vec3 anisotropyB;
	#endif
};
vec3 clearcoatSpecularDirect = vec3( 0.0 );
vec3 clearcoatSpecularIndirect = vec3( 0.0 );
vec3 sheenSpecularDirect = vec3( 0.0 );
vec3 sheenSpecularIndirect = vec3(0.0 );
vec3 Schlick_to_F0( const in vec3 f, const in float f90, const in float dotVH ) {
    float x = clamp( 1.0 - dotVH, 0.0, 1.0 );
    float x2 = x * x;
    float x5 = clamp( x * x2 * x2, 0.0, 0.9999 );
    return ( f - vec3( f90 ) * x5 ) / ( 1.0 - x5 );
}
#ifdef USE_DIFFUSE_ROUGHNESS
	const float EON_EPSILON = 1e-7;
	float FON_DirectionalAlbedo( const in float mu, const in float roughness, const in float A ) {
		float muComp = 1.0 - mu;
		float gOverPi = muComp * ( 0.0571085289 + muComp * ( 0.491881867 + muComp * ( - 0.332181442 + muComp * 0.0714429953 ) ) );
		return A * ( 1.0 + roughness * gOverPi );
	}
	vec3 BRDF_EON( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 diffuseColor, const in float roughness ) {
		vec3 rho = saturate( diffuseColor );
		if ( roughness <= EON_EPSILON ) return BRDF_Lambert( rho );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float s = dot( lightDir, viewDir ) - dotNL * dotNV;
		float sOverT = ( s > 0.0 ) ? s / max( max( dotNL, dotNV ), EON_EPSILON ) : s;
		float A = 1.0 / ( 1.0 + ( 0.5 - 2.0 / ( 3.0 * PI ) ) * roughness );
		vec3 singleScatter = rho * RECIPROCAL_PI * A * ( 1.0 + roughness * sOverT );
		float averageAlbedo = A * ( 1.0 + ( 2.0 / 3.0 - 28.0 / ( 15.0 * PI ) ) * roughness );
		float albedoV = FON_DirectionalAlbedo( dotNV, roughness, A );
		float albedoL = FON_DirectionalAlbedo( dotNL, roughness, A );
		vec3 rhoMultiScatter = rho * rho * averageAlbedo / max( vec3( EON_EPSILON ), vec3( 1.0 ) - rho * ( 1.0 - averageAlbedo ) );
		vec3 multiScatter = rhoMultiScatter * RECIPROCAL_PI
			* max( EON_EPSILON, 1.0 - albedoV )
			* max( EON_EPSILON, 1.0 - albedoL )
			/ max( EON_EPSILON, 1.0 - averageAlbedo );
		return singleScatter + multiScatter;
	}
	vec3 EON_DirectionalAlbedo( const in vec3 diffuseColor, const in float roughness, const in float dotNV ) {
		vec3 rho = saturate( diffuseColor );
		if ( roughness <= EON_EPSILON ) return rho;
		float A = 1.0 / ( 1.0 + ( 0.5 - 2.0 / ( 3.0 * PI ) ) * roughness );
		float directionalAlbedo = FON_DirectionalAlbedo( dotNV, roughness, A );
		float averageAlbedo = A * ( 1.0 + ( 2.0 / 3.0 - 28.0 / ( 15.0 * PI ) ) * roughness );
		vec3 rhoMultiScatter = rho * rho * averageAlbedo / max( vec3( EON_EPSILON ), vec3( 1.0 ) - rho * ( 1.0 - averageAlbedo ) );
		return rho * directionalAlbedo + rhoMultiScatter * ( 1.0 - directionalAlbedo );
	}
#endif
float V_GGX_SmithCorrelated( const in float alpha, const in float dotNL, const in float dotNV ) {
	float a2 = pow2( alpha );
	float gv = dotNL * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNV ) );
	float gl = dotNV * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNL ) );
	return 0.5 / max( gv + gl, EPSILON );
}
float D_GGX( const in float alpha, const in float dotNH ) {
	float a2 = pow2( alpha );
	float denom = pow2( dotNH ) * ( a2 - 1.0 ) + 1.0;
	return RECIPROCAL_PI * a2 / pow2( denom );
}
#ifdef USE_ANISOTROPY
	float V_GGX_SmithCorrelated_Anisotropic( const in float alphaT, const in float alphaB, const in float dotTV, const in float dotBV, const in float dotTL, const in float dotBL, const in float dotNV, const in float dotNL ) {
		float gv = dotNL * length( vec3( alphaT * dotTV, alphaB * dotBV, dotNV ) );
		float gl = dotNV * length( vec3( alphaT * dotTL, alphaB * dotBL, dotNL ) );
		return 0.5 / max( gv + gl, EPSILON );
	}
	float D_GGX_Anisotropic( const in float alphaT, const in float alphaB, const in float dotNH, const in float dotTH, const in float dotBH ) {
		float a2 = alphaT * alphaB;
		highp vec3 v = vec3( alphaB * dotTH, alphaT * dotBH, a2 * dotNH );
		highp float v2 = dot( v, v );
		float w2 = a2 / v2;
		return RECIPROCAL_PI * a2 * pow2 ( w2 );
	}
#endif
#ifdef USE_CLEARCOAT
	vec3 BRDF_GGX_Clearcoat( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material) {
		vec3 f0 = material.clearcoatF0;
		float f90 = material.clearcoatF90;
		float roughness = max( material.clearcoatRoughness, 0.045 );
		float alpha = pow2( roughness );
		vec3 halfDir = normalize( lightDir + viewDir );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float dotNH = saturate( dot( normal, halfDir ) );
		float dotVH = saturate( dot( viewDir, halfDir ) );
		vec3 F = F_Schlick( f0, f90, dotVH );
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
		return F * ( V * D );
	}
#endif
vec3 BRDF_GGX( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material ) {
	vec3 f0 = material.specularColorBlended;
	float f90 = material.specularF90;
	float roughness = max( material.roughness, 0.045 );
	float alpha = pow2( roughness );
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( f0, f90, dotVH );
	#ifdef USE_IRIDESCENCE
		F = mix( F, material.iridescenceFresnel, material.iridescence );
	#endif
	#ifdef USE_ANISOTROPY
		float dotTL = dot( material.anisotropyT, lightDir );
		float dotTV = dot( material.anisotropyT, viewDir );
		float dotTH = dot( material.anisotropyT, halfDir );
		float dotBL = dot( material.anisotropyB, lightDir );
		float dotBV = dot( material.anisotropyB, viewDir );
		float dotBH = dot( material.anisotropyB, halfDir );
		float alphaT = max( material.alphaT, alpha );
		float V = V_GGX_SmithCorrelated_Anisotropic( alphaT, alpha, dotTV, dotBV, dotTL, dotBL, dotNV, dotNL );
		float D = D_GGX_Anisotropic( alphaT, alpha, dotNH, dotTH, dotBH );
	#else
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
	#endif
	return F * ( V * D );
}
vec2 LTC_Uv( const in vec3 N, const in vec3 V, const in float roughness ) {
	const float LUT_SIZE = 64.0;
	const float LUT_SCALE = ( LUT_SIZE - 1.0 ) / LUT_SIZE;
	const float LUT_BIAS = 0.5 / LUT_SIZE;
	float dotNV = saturate( dot( N, V ) );
	vec2 uv = vec2( roughness, sqrt( 1.0 - dotNV ) );
	uv = uv * LUT_SCALE + LUT_BIAS;
	return uv;
}
float LTC_ClippedSphereFormFactor( const in vec3 f ) {
	float l = length( f );
	return max( ( l * l + f.z ) / ( l + 1.0 ), 0.0 );
}
vec3 LTC_EdgeVectorFormFactor( const in vec3 v1, const in vec3 v2 ) {
	float x = dot( v1, v2 );
	float y = abs( x );
	float a = 0.8543985 + ( 0.4965155 + 0.0145206 * y ) * y;
	float b = 3.4175940 + ( 4.1616724 + y ) * y;
	float v = a / b;
	float theta_sintheta = ( x > 0.0 ) ? v : 0.5 * inversesqrt( max( 1.0 - x * x, 1e-7 ) ) - v;
	return cross( v1, v2 ) * theta_sintheta;
}
vec3 LTC_Evaluate( const in vec3 N, const in vec3 V, const in vec3 P, const in mat3 mInv, const in vec3 rectCoords[ 4 ] ) {
	vec3 v1 = rectCoords[ 1 ] - rectCoords[ 0 ];
	vec3 v2 = rectCoords[ 3 ] - rectCoords[ 0 ];
	vec3 lightNormal = cross( v1, v2 );
	if( dot( lightNormal, P - rectCoords[ 0 ] ) < 0.0 ) return vec3( 0.0 );
	vec3 T1, T2;
	T1 = normalize( V - N * dot( V, N ) );
	T2 = - cross( N, T1 );
	mat3 mat = mInv * transpose( mat3( T1, T2, N ) );
	vec3 coords[ 4 ];
	coords[ 0 ] = mat * ( rectCoords[ 0 ] - P );
	coords[ 1 ] = mat * ( rectCoords[ 1 ] - P );
	coords[ 2 ] = mat * ( rectCoords[ 2 ] - P );
	coords[ 3 ] = mat * ( rectCoords[ 3 ] - P );
	coords[ 0 ] = normalize( coords[ 0 ] );
	coords[ 1 ] = normalize( coords[ 1 ] );
	coords[ 2 ] = normalize( coords[ 2 ] );
	coords[ 3 ] = normalize( coords[ 3 ] );
	vec3 vectorFormFactor = vec3( 0.0 );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 0 ], coords[ 1 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 1 ], coords[ 2 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 2 ], coords[ 3 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 3 ], coords[ 0 ] );
	float result = LTC_ClippedSphereFormFactor( vectorFormFactor );
	return vec3( result );
}
#if defined( USE_SHEEN )
float D_Charlie( float roughness, float dotNH ) {
	float alpha = pow2( roughness );
	float invAlpha = 1.0 / alpha;
	float cos2h = dotNH * dotNH;
	float sin2h = max( 1.0 - cos2h, 0.0078125 );
	return ( 2.0 + invAlpha ) * pow( sin2h, invAlpha * 0.5 ) / ( 2.0 * PI );
}
float V_Neubelt( float dotNV, float dotNL ) {
	return saturate( 1.0 / ( 4.0 * ( dotNL + dotNV - dotNL * dotNV ) ) );
}
vec3 BRDF_Sheen( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, vec3 sheenColor, const in float sheenRoughness ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float D = D_Charlie( sheenRoughness, dotNH );
	float V = V_Neubelt( dotNV, dotNL );
	return sheenColor * ( D * V );
}
#endif
float IBLSheenBRDF( const in vec3 normal, const in vec3 viewDir, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	float r2 = roughness * roughness;
	float rInv = 1.0 / ( roughness + 0.1 );
	float a = -1.9362 + 1.0678 * roughness + 0.4573 * r2 - 0.8469 * rInv;
	float b = -0.6014 + 0.5538 * roughness - 0.4670 * r2 - 0.1255 * rInv;
	float DG = exp( a * dotNV + b );
	return saturate( DG );
}
vec3 EnvironmentBRDF( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	vec2 fab = texture2D( dfgLUT, vec2( roughness, dotNV ) ).rg;
	return specularColor * fab.x + specularF90 * fab.y;
}
#ifdef USE_IRIDESCENCE
void computeMultiscatteringIridescence( const in vec2 fab, const in vec3 specularColor, const in float specularF90, const in float iridescence, const in vec3 iridescenceF0, inout vec3 singleScatter, inout vec3 multiScatter ) {
#else
void computeMultiscattering( const in vec2 fab, const in vec3 specularColor, const in float specularF90, inout vec3 singleScatter, inout vec3 multiScatter ) {
#endif
	#ifdef USE_IRIDESCENCE
		vec3 Fr = mix( specularColor, iridescenceF0, iridescence );
	#else
		vec3 Fr = specularColor;
	#endif
	vec3 FssEss = Fr * fab.x + specularF90 * fab.y;
	float Ess = fab.x + fab.y;
	float Ems = 1.0 - Ess;
	vec3 Favg = Fr + ( 1.0 - Fr ) * 0.047619;	vec3 Fms = FssEss * Favg / ( 1.0 - Ems * Favg );
	singleScatter += FssEss;
	multiScatter += Fms * Ems;
}
#if NUM_RECT_AREA_LIGHTS > 0
	void RE_Direct_RectArea_Physical( const in RectAreaLight rectAreaLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
		vec3 normal = geometryNormal;
		vec3 viewDir = geometryViewDir;
		vec3 position = geometryPosition;
		vec3 lightPos = rectAreaLight.position;
		vec3 halfWidth = rectAreaLight.halfWidth;
		vec3 halfHeight = rectAreaLight.halfHeight;
		vec3 lightColor = rectAreaLight.color;
		float roughness = material.roughness;
		vec3 rectCoords[ 4 ];
		rectCoords[ 0 ] = lightPos + halfWidth - halfHeight;		rectCoords[ 1 ] = lightPos - halfWidth - halfHeight;
		rectCoords[ 2 ] = lightPos - halfWidth + halfHeight;
		rectCoords[ 3 ] = lightPos + halfWidth + halfHeight;
		vec2 uv = LTC_Uv( normal, viewDir, roughness );
		vec4 t1 = texture2D( ltc_1, uv );
		vec4 t2 = texture2D( ltc_2, uv );
		mat3 mInv = mat3(
			vec3( t1.x, 0, t1.y ),
			vec3(    0, 1,    0 ),
			vec3( t1.z, 0, t1.w )
		);
		vec3 fresnel = ( material.specularColorBlended * t2.x + ( material.specularF90 - material.specularColorBlended ) * t2.y );
		reflectedLight.directSpecular += lightColor * fresnel * LTC_Evaluate( normal, viewDir, position, mInv, rectCoords );
		reflectedLight.directDiffuse += lightColor * material.diffuseContribution * LTC_Evaluate( normal, viewDir, position, mat3( 1.0 ), rectCoords );
		#ifdef USE_CLEARCOAT
			vec3 Ncc = geometryClearcoatNormal;
			vec2 uvClearcoat = LTC_Uv( Ncc, viewDir, material.clearcoatRoughness );
			vec4 t1Clearcoat = texture2D( ltc_1, uvClearcoat );
			vec4 t2Clearcoat = texture2D( ltc_2, uvClearcoat );
			mat3 mInvClearcoat = mat3(
				vec3( t1Clearcoat.x, 0, t1Clearcoat.y ),
				vec3(             0, 1,             0 ),
				vec3( t1Clearcoat.z, 0, t1Clearcoat.w )
			);
			vec3 fresnelClearcoat = material.clearcoatF0 * t2Clearcoat.x + ( material.clearcoatF90 - material.clearcoatF0 ) * t2Clearcoat.y;
			clearcoatSpecularDirect += lightColor * fresnelClearcoat * LTC_Evaluate( Ncc, viewDir, position, mInvClearcoat, rectCoords );
		#endif
	}
#endif
void RE_Direct_Physical( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	#ifdef USE_CLEARCOAT
		float dotNLcc = saturate( dot( geometryClearcoatNormal, directLight.direction ) );
		vec3 ccIrradiance = dotNLcc * directLight.color;
		clearcoatSpecularDirect += ccIrradiance * BRDF_GGX_Clearcoat( directLight.direction, geometryViewDir, geometryClearcoatNormal, material );
	#endif
	#ifdef USE_SHEEN
 
 		sheenSpecularDirect += irradiance * BRDF_Sheen( directLight.direction, geometryViewDir, geometryNormal, material.sheenColor, material.sheenRoughness );
 
 		float sheenAlbedoV = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
 		float sheenAlbedoL = IBLSheenBRDF( geometryNormal, directLight.direction, material.sheenRoughness );
 
 		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * max( sheenAlbedoV, sheenAlbedoL );
 
 		irradiance *= sheenEnergyComp;
 
 	#endif
	vec3 specularBRDF = BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );
	#ifdef USE_RETROREFLECTION
		vec3 retroViewDir = reflect( - geometryViewDir, geometryNormal );
		vec3 retroSpecularBRDF = BRDF_GGX( directLight.direction, retroViewDir, geometryNormal, material );
		specularBRDF = mix( specularBRDF, retroSpecularBRDF, saturate( material.retroreflectivity ) );
	#endif
	reflectedLight.directSpecular += irradiance * specularBRDF * material.multiScatteringCompensation;
	vec3 halfDir = normalize( directLight.direction + geometryViewDir );
	float dotVH = saturate( dot( geometryViewDir, halfDir ) );
	vec3 F = F_Schlick( material.specularColor, material.specularF90, dotVH );
	#ifdef USE_RETROREFLECTION
		vec3 retroHalfDir = normalize( directLight.direction + retroViewDir );
		float dotRetroVH = saturate( dot( retroViewDir, retroHalfDir ) );
		vec3 retroF = F_Schlick( material.specularColor, material.specularF90, dotRetroVH );
		F = mix( F, retroF, saturate( material.retroreflectivity ) );
	#endif
	#ifdef USE_DIFFUSE_ROUGHNESS
		vec3 diffuseBRDF = BRDF_EON( directLight.direction, geometryViewDir, geometryNormal, material.diffuseColor, material.diffuseRoughness ) * ( 1.0 - material.metalness );
	#else
		vec3 diffuseBRDF = BRDF_Lambert( material.diffuseContribution );
	#endif
	reflectedLight.directDiffuse += irradiance * diffuseBRDF * ( 1.0 - F );
}
void RE_IndirectDiffuse_Physical( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 singleScattering = vec3( 0.0 );
	vec3 multiScattering = vec3( 0.0 );
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( material.dfg, material.specularColor, material.specularF90, material.iridescence, material.iridescenceF0Dielectric, singleScattering, multiScattering );
	#else
		computeMultiscattering( material.dfg, material.specularColor, material.specularF90, singleScattering, multiScattering );
	#endif
	#ifdef USE_DIFFUSE_ROUGHNESS
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		vec3 diffuseAlbedo = EON_DirectionalAlbedo( material.diffuseColor, material.diffuseRoughness, dotNV ) * ( 1.0 - material.metalness );
		vec3 diffuse = irradiance * RECIPROCAL_PI * diffuseAlbedo * ( 1.0 - singleScattering - multiScattering );
	#else
		vec3 diffuse = irradiance * BRDF_Lambert( material.diffuseContribution ) * ( 1.0 - singleScattering - multiScattering );
	#endif
	#ifdef USE_SHEEN
		float sheenAlbedo = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
		sheenSpecularIndirect += irradiance * material.sheenColor * sheenAlbedo * RECIPROCAL_PI;
		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * sheenAlbedo;
		diffuse *= sheenEnergyComp;
	#endif
	reflectedLight.indirectDiffuse += diffuse;
}
void RE_IndirectSpecular_Physical( const in vec3 radiance, const in vec3 irradiance, const in vec3 clearcoatRadiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
	#ifdef USE_CLEARCOAT
		clearcoatSpecularIndirect += clearcoatRadiance * EnvironmentBRDF( geometryClearcoatNormal, geometryViewDir, material.clearcoatF0, material.clearcoatF90, material.clearcoatRoughness );
	#endif
	#ifdef USE_SHEEN
		sheenSpecularIndirect += irradiance * material.sheenColor * IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness ) * RECIPROCAL_PI;
 	#endif
	vec3 singleScatteringDielectric = vec3( 0.0 );
	vec3 multiScatteringDielectric = vec3( 0.0 );
	vec3 singleScatteringMetallic = vec3( 0.0 );
	vec3 multiScatteringMetallic = vec3( 0.0 );
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( material.dfg, material.specularColor, material.specularF90, material.iridescence, material.iridescenceF0Dielectric, singleScatteringDielectric, multiScatteringDielectric );
		computeMultiscatteringIridescence( material.dfg, material.diffuseColor, material.specularF90, material.iridescence, material.iridescenceF0Metallic, singleScatteringMetallic, multiScatteringMetallic );
	#else
		computeMultiscattering( material.dfg, material.specularColor, material.specularF90, singleScatteringDielectric, multiScatteringDielectric );
		computeMultiscattering( material.dfg, material.diffuseColor, material.specularF90, singleScatteringMetallic, multiScatteringMetallic );
	#endif
	vec3 singleScattering = mix( singleScatteringDielectric, singleScatteringMetallic, material.metalness );
	vec3 multiScattering = mix( multiScatteringDielectric, multiScatteringMetallic, material.metalness );
	vec3 totalScatteringDielectric = singleScatteringDielectric + multiScatteringDielectric;
	#ifdef USE_DIFFUSE_ROUGHNESS
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		vec3 diffuse = EON_DirectionalAlbedo( material.diffuseColor, material.diffuseRoughness, dotNV ) * ( 1.0 - material.metalness ) * ( 1.0 - totalScatteringDielectric );
	#else
		vec3 diffuse = material.diffuseContribution * ( 1.0 - totalScatteringDielectric );
	#endif
	vec3 cosineWeightedIrradiance = irradiance * RECIPROCAL_PI;
	vec3 indirectSpecular = radiance * singleScattering;
	indirectSpecular += multiScattering * cosineWeightedIrradiance;
	vec3 indirectDiffuse = diffuse * cosineWeightedIrradiance;
	#ifdef USE_SHEEN
		float sheenAlbedo = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * sheenAlbedo;
		indirectSpecular *= sheenEnergyComp;
		indirectDiffuse *= sheenEnergyComp;
	#endif
	reflectedLight.indirectSpecular += indirectSpecular;
	reflectedLight.indirectDiffuse += indirectDiffuse;
}
#define RE_Direct				RE_Direct_Physical
#define RE_Direct_RectArea		RE_Direct_RectArea_Physical
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Physical
#define RE_IndirectSpecular		RE_IndirectSpecular_Physical
float computeSpecularOcclusion( const in float dotNV, const in float ambientOcclusion, const in float roughness ) {
	return saturate( pow( dotNV + ambientOcclusion, exp2( - 16.0 * roughness - 1.0 ) ) - 1.0 + ambientOcclusion );
}~
vec3 geometryPosition = - vViewPosition;
vec3 geometryNormal = normal;
vec3 geometryViewDir = ( isOrthographic ) ? vec3( 0, 0, 1 ) : normalize( vViewPosition );
vec3 geometryClearcoatNormal = vec3( 0.0 );
#ifdef USE_CLEARCOAT
	geometryClearcoatNormal = clearcoatNormal;
#endif
#ifdef USE_IRIDESCENCE
	float dotNVi = saturate( dot( normal, geometryViewDir ) );
	if ( material.iridescenceThickness == 0.0 ) {
		material.iridescence = 0.0;
	} else {
		material.iridescence = saturate( material.iridescence );
	}
	if ( material.iridescence > 0.0 ) {
		vec3 iridescenceFresnelDielectric = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.specularColor );
		vec3 iridescenceFresnelMetallic = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.diffuseColor );
		material.iridescenceFresnel = mix( iridescenceFresnelDielectric, iridescenceFresnelMetallic, material.metalness );
		material.iridescenceF0Dielectric = Schlick_to_F0( iridescenceFresnelDielectric, 1.0, dotNVi );
		material.iridescenceF0Metallic = Schlick_to_F0( iridescenceFresnelMetallic, 1.0, dotNVi );
	}
#endif
#ifdef STANDARD
	float dotNVms = saturate( dot( geometryNormal, geometryViewDir ) );
	material.dfg = texture2D( dfgLUT, vec2( material.roughness, dotNVms ) ).rg;
	#if ( NUM_SUN_LIGHTS > 0 || NUM_DIR_LIGHTS > 0 || NUM_POINT_LIGHTS > 0 || NUM_SPOT_LIGHTS > 0 )
		float EssMs = material.dfg.x + material.dfg.y;
		material.multiScatteringCompensation = 1.0 + material.specularColorBlended * ( 1.0 / EssMs - 1.0 );
	#endif
#endif
IncidentLight directLight;
#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )
	PointLight pointLight;
	#if defined( USE_SHADOWMAP ) && NUM_POINT_LIGHT_SHADOWS > 0
	PointLightShadow pointLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {
		pointLight = pointLights[ i ];
		getPointLightInfo( pointLight, geometryPosition, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_POINT_LIGHT_SHADOWS ) && ( defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_BASIC ) )
		pointLightShadow = pointLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getPointShadow( pointShadowMap[ i ], pointLightShadow.shadowMapSize, pointLightShadow.shadowIntensity, pointLightShadow.shadowBias, pointLightShadow.shadowRadius, vPointShadowCoord[ i ], pointLightShadow.shadowCameraNear, pointLightShadow.shadowCameraFar ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )
	SpotLight spotLight;
	vec4 spotColor;
	vec3 spotLightCoord;
	bool inSpotLightMap;
	#if defined( USE_SHADOWMAP ) && NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHTS; i ++ ) {
		spotLight = spotLights[ i ];
		getSpotLightInfo( spotLight, geometryPosition, directLight );
		#if ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#define SPOT_LIGHT_MAP_INDEX UNROLLED_LOOP_INDEX
		#elif ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		#define SPOT_LIGHT_MAP_INDEX NUM_SPOT_LIGHT_MAPS
		#else
		#define SPOT_LIGHT_MAP_INDEX ( UNROLLED_LOOP_INDEX - NUM_SPOT_LIGHT_SHADOWS + NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#endif
		#if ( SPOT_LIGHT_MAP_INDEX < NUM_SPOT_LIGHT_MAPS )
			spotLightCoord = vSpotLightCoord[ i ].xyz / vSpotLightCoord[ i ].w;
			inSpotLightMap = all( lessThan( abs( spotLightCoord * 2. - 1. ), vec3( 1.0 ) ) );
			spotColor = texture2D( spotLightMap[ SPOT_LIGHT_MAP_INDEX ], spotLightCoord.xy );
			directLight.color = inSpotLightMap ? directLight.color * spotColor.rgb : directLight.color;
		#endif
		#undef SPOT_LIGHT_MAP_INDEX
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		spotLightShadow = spotLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( spotShadowMap[ i ], spotLightShadow.shadowMapSize, spotLightShadow.shadowIntensity, spotLightShadow.shadowBias, spotLightShadow.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SUN_LIGHTS > 0 ) && defined( RE_Direct )
	SunLight sunLight;
	#if defined( USE_SHADOWMAP ) && NUM_SUN_LIGHT_SHADOWS > 0
	SunLightShadow sunLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SUN_LIGHTS; i ++ ) {
		sunLight = sunLights[ i ];
		getSunLightInfo( sunLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SUN_LIGHT_SHADOWS )
		sunLightShadow = sunLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getSunShadow( sunShadowMap[ i ], sunLightShadow, UNROLLED_LOOP_INDEX ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
	DirectionalLight directionalLight;
	#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {
		directionalLight = directionalLights[ i ];
		getDirectionalLightInfo( directionalLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
		directionalLightShadow = directionalLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_RECT_AREA_LIGHTS > 0 ) && defined( RE_Direct_RectArea )
	RectAreaLight rectAreaLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_RECT_AREA_LIGHTS; i ++ ) {
		rectAreaLight = rectAreaLights[ i ];
		RE_Direct_RectArea( rectAreaLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if defined( RE_IndirectDiffuse )
	vec3 iblIrradiance = vec3( 0.0 );
	vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );
	#if defined( USE_LIGHT_PROBES )
		irradiance += getLightProbeIrradiance( lightProbe, geometryNormal );
	#endif
	#if ( NUM_HEMI_LIGHTS > 0 )
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) {
			irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_LIGHT_PROBE_GRIDS > 0
		vec3 probeWorldPos = ( ( vec4( geometryPosition, 1.0 ) - viewMatrix[ 3 ] ) * viewMatrix ).xyz;
		vec3 probeWorldNormal = transformNormalByInverseViewMatrix( geometryNormal, viewMatrix );
		int probeGrid = - 1;
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_LIGHT_PROBE_GRIDS; i ++ ) {
			if ( isInsideLightProbeGrid( probeWorldPos, probeWorldNormal, probesMin[ i ], probesMax[ i ], probesResolution[ i ] ) ) probeGrid = UNROLLED_LOOP_INDEX;
		}
		#pragma unroll_loop_end
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_LIGHT_PROBE_GRIDS; i ++ ) {
			if ( probeGrid == UNROLLED_LOOP_INDEX ) irradiance += getLightProbeGridIrradiance( probesSH[ i ], probesMin[ i ], probesMax[ i ], probesResolution[ i ], probeWorldPos, probeWorldNormal );
		}
		#pragma unroll_loop_end
	#endif
#endif
#if defined( RE_IndirectSpecular )
	vec3 radiance = vec3( 0.0 );
	vec3 clearcoatRadiance = vec3( 0.0 );
#endif~#if defined( RE_IndirectDiffuse )
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		vec3 lightMapIrradiance = lightMapTexel.rgb * lightMapIntensity;
		irradiance += lightMapIrradiance;
	#endif
	#if defined( USE_ENVMAP ) && defined( ENVMAP_TYPE_PMREM )
		#if defined( STANDARD ) || defined( LAMBERT ) || defined( PHONG )
			iblIrradiance += getIBLIrradiance( geometryNormal );
		#endif
	#endif
#endif
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
	#ifdef USE_ANISOTROPY
		vec3 iblRadiance = getIBLAnisotropyRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
	#else
		vec3 iblRadiance = getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );
	#endif
	#ifdef USE_RETROREFLECTION
		#ifdef USE_ANISOTROPY
			vec3 retroIBLRadiance = getIBLAnisotropyRetroRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
		#else
			vec3 retroIBLRadiance = getIBLRetroRadiance( geometryViewDir, geometryNormal, material.roughness );
		#endif
		iblRadiance = mix( iblRadiance, retroIBLRadiance, saturate( material.retroreflectivity ) );
	#endif
	radiance += iblRadiance;
	#ifdef USE_CLEARCOAT
		clearcoatRadiance += getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness );
	#endif
#endif~#if defined( RE_IndirectDiffuse )
	#if defined( LAMBERT ) || defined( PHONG )
		irradiance += iblIrradiance;
	#endif
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif~#if NUM_LIGHT_PROBE_GRIDS > 0
uniform highp sampler3D probesSH[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesMin[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesMax[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesResolution[ NUM_LIGHT_PROBE_GRIDS ];
bool isInsideLightProbeGrid( vec3 worldPos, vec3 worldNormal, vec3 probesMin, vec3 probesMax, vec3 probesResolution ) {
	vec3 spacing = ( probesMax - probesMin ) / probesResolution;
	vec3 samplePos = worldPos + worldNormal * spacing * 0.5;
	vec3 margin = spacing * 0.01;
	return all( greaterThanEqual( samplePos, probesMin - margin ) ) && all( lessThanEqual( samplePos, probesMax + margin ) );
}
vec3 getLightProbeGridIrradiance( highp sampler3D probesSH, vec3 probesMin, vec3 probesMax, vec3 probesResolution, vec3 worldPos, vec3 worldNormal ) {
	vec3 res = probesResolution;
	vec3 gridRange = probesMax - probesMin;
	vec3 probeSpacing = gridRange / res;
	vec3 samplePos = worldPos + worldNormal * probeSpacing * 0.5;
	vec3 uvw = clamp( ( samplePos - probesMin ) / gridRange, 0.5 / res, 1.0 - 0.5 / res );
	float nz          = res.z;
	float paddedSlices = nz + 2.0;
	float atlasDepth  = 7.0 * paddedSlices;
	float uvZBase     = uvw.z * nz + 1.0;
	vec4 s0 = texture( probesSH, vec3( uvw.xy, ( uvZBase                       ) / atlasDepth ) );
	vec4 s1 = texture( probesSH, vec3( uvw.xy, ( uvZBase +       paddedSlices   ) / atlasDepth ) );
	vec4 s2 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 2.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s3 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 3.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s4 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 4.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s5 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 5.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s6 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 6.0 * paddedSlices   ) / atlasDepth ) );
	vec3 c0 = s0.xyz;
	vec3 c1 = vec3( s0.w, s1.xy );
	vec3 c2 = vec3( s1.zw, s2.x );
	vec3 c3 = s2.yzw;
	vec3 c4 = s3.xyz;
	vec3 c5 = vec3( s3.w, s4.xy );
	vec3 c6 = vec3( s4.zw, s5.x );
	vec3 c7 = s5.yzw;
	vec3 c8 = s6.xyz;
	float x = worldNormal.x, y = worldNormal.y, z = worldNormal.z;
	vec3 result = c0 * 0.886227;
	result += c1 * 2.0 * 0.511664 * y;
	result += c2 * 2.0 * 0.511664 * z;
	result += c3 * 2.0 * 0.511664 * x;
	result += c4 * 2.0 * 0.429043 * x * y;
	result += c5 * 2.0 * 0.429043 * y * z;
	result += c6 * ( 0.743125 * z * z - 0.247708 );
	result += c7 * 2.0 * 0.429043 * x * z;
	result += c8 * 0.429043 * ( x * x - y * y );
	return max( result, vec3( 0.0 ) );
}
#endif~#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif~#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif~#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	varying float vFragDepth;
	varying float vIsPerspective;
#endif~#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif~#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif~#ifdef USE_MAP
	uniform sampler2D map;
#endif~#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
	#if defined( USE_POINTS_UV )
		vec2 uv = vUv;
	#else
		vec2 uv = ( uvTransform * vec3( gl_PointCoord.x, 1.0 - gl_PointCoord.y, 1 ) ).xy;
	#endif
#endif
#ifdef USE_MAP
	diffuseColor *= texture2D( map, uv );
#endif
#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, uv ).g;
#endif~#if defined( USE_POINTS_UV )
	varying vec2 vUv;
#else
	#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
		uniform mat3 uvTransform;
	#endif
#endif
#ifdef USE_MAP
	uniform sampler2D map;
#endif
#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif~float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif~#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif~#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif~#if defined( USE_MORPHCOLORS )
	#if defined( USE_COLOR_ALPHA )
		vColor *= morphTargetBaseInfluence;
	#elif defined( USE_COLOR )
		vColor.rgb *= morphTargetBaseInfluence;
	#endif
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		#if defined( USE_COLOR_ALPHA )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ) * morphTargetInfluences[ i ];
		#elif defined( USE_COLOR )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor.rgb += getMorph( gl_VertexID, i, 2 ).rgb * morphTargetInfluences[ i ];
		#endif
	}
#endif~#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif~#ifdef USE_MORPHTARGETS
	#ifndef USE_INSTANCING_MORPH
		uniform float morphTargetBaseInfluence;
		uniform float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	#endif
	uniform sampler2DArray morphTargetsTexture;
	uniform ivec2 morphTargetsTextureSize;
	vec4 getMorph( const in int vertexIndex, const in int morphTargetIndex, const in int offset ) {
		int texelIndex = vertexIndex * MORPHTARGETS_TEXTURE_STRIDE + offset;
		int y = texelIndex / morphTargetsTextureSize.x;
		int x = texelIndex - y * morphTargetsTextureSize.x;
		ivec3 morphUV = ivec3( x, y, morphTargetIndex );
		return texelFetch( morphTargetsTexture, morphUV, 0 );
	}
#endif~#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif~float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
#ifdef FLAT_SHADED
	vec3 fdx = dFdx( vViewPosition );
	vec3 fdy = dFdy( vViewPosition );
	vec3 normal = normalize( cross( fdx, fdy ) );
#else
	vec3 normal = normalize( vNormal );
	#ifdef DOUBLE_SIDED
		normal *= faceDirection;
	#endif
#endif
#if defined( USE_NORMALMAP_TANGENTSPACE ) || defined( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY )
	#ifdef USE_TANGENT
		mat3 tbn = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn = getTangentFrame( - vViewPosition, normal,
		#if defined( USE_NORMALMAP )
			vNormalMapUv
		#elif defined( USE_CLEARCOAT_NORMALMAP )
			vClearcoatNormalMapUv
		#else
			vUv
		#endif
		);
	#endif
	#ifdef DOUBLE_SIDED
		tbn[0] *= faceDirection;
		tbn[1] *= faceDirection;
	#endif
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	#ifdef USE_TANGENT
		mat3 tbn2 = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn2 = getTangentFrame( - vViewPosition, normal, vClearcoatNormalMapUv );
	#endif
	#ifdef DOUBLE_SIDED
		tbn2[0] *= faceDirection;
		tbn2[1] *= faceDirection;
	#endif
#endif
vec3 nonPerturbedNormal = normal;~#ifdef USE_NORMALMAP_OBJECTSPACE
	normal = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#ifdef FLIP_SIDED
		normal = - normal;
	#endif
	#ifdef DOUBLE_SIDED
		normal = normal * faceDirection;
	#endif
	normal = normalize( normalMatrix * normal );
#elif defined( USE_NORMALMAP_TANGENTSPACE )
	vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#if defined( USE_PACKED_NORMALMAP )
		mapN = vec3( mapN.xy, sqrt( saturate( 1.0 - dot( mapN.xy, mapN.xy ) ) ) );
	#endif
	mapN.xy *= normalScale;
	normal = normalize( tbn * mapN );
#elif defined( USE_BUMPMAP )
	normal = perturbNormalArb( - vViewPosition, normal, dHdxy_fwd(), faceDirection );
#endif~#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif~#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif~#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
		#ifdef FLIP_SIDED
			vBitangent = - vBitangent;
		#endif
	#endif
#endif~#ifdef USE_NORMALMAP
	uniform sampler2D normalMap;
	uniform vec2 normalScale;
#endif
#ifdef USE_NORMALMAP_OBJECTSPACE
	uniform mat3 normalMatrix;
#endif
#if ! defined ( USE_TANGENT ) && ( defined ( USE_NORMALMAP_TANGENTSPACE ) || defined ( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY ) )
	mat3 getTangentFrame( vec3 eye_pos, vec3 surf_norm, vec2 uv ) {
		vec3 q0 = dFdx( eye_pos.xyz );
		vec3 q1 = dFdy( eye_pos.xyz );
		vec2 st0 = dFdx( uv.st );
		vec2 st1 = dFdy( uv.st );
		vec3 N = surf_norm;
		vec3 q1perp = cross( q1, N );
		vec3 q0perp = cross( N, q0 );
		vec3 T = q1perp * st0.x + q0perp * st1.x;
		vec3 B = q1perp * st0.y + q0perp * st1.y;
		float det = max( dot( T, T ), dot( B, B ) );
		float scale = ( det == 0.0 ) ? 0.0 : inversesqrt( det );
		return mat3( T * scale, B * scale, N );
	}
#endif~#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif~#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif~#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif~#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif~#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );~vec3 packNormalToRGB( const in vec3 normal ) {
	return normalize( normal ) * 0.5 + 0.5;
}
vec3 unpackRGBToNormal( const in vec3 rgb ) {
	return 2.0 * rgb.xyz - 1.0;
}
const float PackUpscale = 256. / 255.;const float UnpackDownscale = 255. / 256.;const float ShiftRight8 = 1. / 256.;
const float Inv255 = 1. / 255.;
const vec4 PackFactors = vec4( 1.0, 256.0, 256.0 * 256.0, 256.0 * 256.0 * 256.0 );
const vec2 UnpackFactors2 = vec2( UnpackDownscale, 1.0 / PackFactors.g );
const vec3 UnpackFactors3 = vec3( UnpackDownscale / PackFactors.rg, 1.0 / PackFactors.b );
const vec4 UnpackFactors4 = vec4( UnpackDownscale / PackFactors.rgb, 1.0 / PackFactors.a );
vec4 packDepthToRGBA( const in float v ) {
	if( v <= 0.0 )
		return vec4( 0., 0., 0., 0. );
	if( v >= 1.0 )
		return vec4( 1., 1., 1., 1. );
	float vuf;
	float af = modf( v * PackFactors.a, vuf );
	float bf = modf( vuf * ShiftRight8, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec4( vuf * Inv255, gf * PackUpscale, bf * PackUpscale, af );
}
vec3 packDepthToRGB( const in float v ) {
	if( v <= 0.0 )
		return vec3( 0., 0., 0. );
	if( v >= 1.0 )
		return vec3( 1., 1., 1. );
	float vuf;
	float bf = modf( v * PackFactors.b, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec3( vuf * Inv255, gf * PackUpscale, bf );
}
vec2 packDepthToRG( const in float v ) {
	if( v <= 0.0 )
		return vec2( 0., 0. );
	if( v >= 1.0 )
		return vec2( 1., 1. );
	float vuf;
	float gf = modf( v * 256., vuf );
	return vec2( vuf * Inv255, gf );
}
float unpackRGBAToDepth( const in vec4 v ) {
	return dot( v, UnpackFactors4 );
}
float unpackRGBToDepth( const in vec3 v ) {
	return dot( v, UnpackFactors3 );
}
float unpackRGToDepth( const in vec2 v ) {
	return v.r * UnpackFactors2.r + v.g * UnpackFactors2.g;
}
vec4 pack2HalfToRGBA( const in vec2 v ) {
	vec4 r = vec4( v.x, fract( v.x * 255.0 ), v.y, fract( v.y * 255.0 ) );
	return vec4( r.x - r.y / 255.0, r.y, r.z - r.w / 255.0, r.w );
}
vec2 unpackRGBATo2Half( const in vec4 v ) {
	return vec2( v.x + ( v.y / 255.0 ), v.z + ( v.w / 255.0 ) );
}
float viewZToOrthographicDepth( const in float viewZ, const in float near, const in float far ) {
	return ( viewZ + near ) / ( near - far );
}
float orthographicDepthToViewZ( const in float depth, const in float near, const in float far ) {
	#ifdef USE_REVERSED_DEPTH_BUFFER
	
		return depth * ( far - near ) - far;
	#else
		return depth * ( near - far ) - near;
	#endif
}
float viewZToPerspectiveDepth( const in float viewZ, const in float near, const in float far ) {
	return ( ( near + viewZ ) * far ) / ( ( far - near ) * viewZ );
}
float perspectiveDepthToViewZ( const in float depth, const in float near, const in float far ) {
	
	#ifdef USE_REVERSED_DEPTH_BUFFER
		return ( near * far ) / ( ( near - far ) * depth - near );
	#else
		return ( near * far ) / ( ( far - near ) * depth - far );
	#endif
}~#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif~vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;~#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif~#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif~float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif~#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif~#if NUM_SPOT_LIGHT_COORDS > 0
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#if NUM_SPOT_LIGHT_MAPS > 0
	uniform sampler2D spotLightMap[ NUM_SPOT_LIGHT_MAPS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
		#define SUN_LIGHT_CASCADES 2
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow sunShadowMap[ NUM_SUN_LIGHT_SHADOWS ];
		#else
			uniform sampler2D sunShadowMap[ NUM_SUN_LIGHT_SHADOWS ];
		#endif
		uniform mat4 sunShadowMatrix[ NUM_SUN_LIGHT_SHADOWS * SUN_LIGHT_CASCADES ];
		uniform vec4 sunShadowCascade[ NUM_SUN_LIGHT_SHADOWS * SUN_LIGHT_CASCADES ];
		varying vec4 vSunShadowWorldPosition;
		varying vec3 vSunShadowWorldNormal;
		struct SunLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SunLightShadow sunLightShadows[ NUM_SUN_LIGHT_SHADOWS ];
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		#else
			uniform sampler2D directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		#endif
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		#else
			uniform sampler2D spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		#endif
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform samplerCubeShadow pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		#elif defined( SHADOWMAP_TYPE_BASIC )
			uniform samplerCube pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		#endif
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
	#if defined( SHADOWMAP_TYPE_PCF )
		float interleavedGradientNoise( vec2 position ) {
			return fract( 52.9829189 * fract( dot( position, vec2( 0.06711056, 0.00583715 ) ) ) );
		}
		vec2 vogelDiskSample( int sampleIndex, int samplesCount, float phi ) {
			const float goldenAngle = 2.399963229728653;
			float r = sqrt( ( float( sampleIndex ) + 0.5 ) / float( samplesCount ) );
			float theta = float( sampleIndex ) * goldenAngle + phi;
			return vec2( cos( theta ), sin( theta ) ) * r;
		}
	#endif
	#if defined( SHADOWMAP_TYPE_PCF )
		float getShadow( sampler2DShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
				vec2 radius = shadowRadius * texelSize;
				float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
				shadow = (
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 0, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 1, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 2, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 3, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 4, 5, phi ) * radius, shadowCoord.z ) )
				) * 0.2;
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#elif defined( SHADOWMAP_TYPE_VSM )
		float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				vec2 distribution = texture2D( shadowMap, shadowCoord.xy ).rg;
				float mean = distribution.x;
				float variance = distribution.y * distribution.y;
				#ifdef USE_REVERSED_DEPTH_BUFFER
					float hard_shadow = step( mean, shadowCoord.z );
				#else
					float hard_shadow = step( shadowCoord.z, mean );
				#endif
				
				if ( hard_shadow == 1.0 ) {
					shadow = 1.0;
				} else {
					variance = max( variance, 0.0000001 );
					float d = shadowCoord.z - mean;
					float p_max = variance / ( variance + d * d );
					p_max = clamp( ( p_max - 0.3 ) / 0.65, 0.0, 1.0 );
					shadow = max( hard_shadow, p_max );
				}
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#else
		float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				float depth = texture2D( shadowMap, shadowCoord.xy ).r;
				#ifdef USE_REVERSED_DEPTH_BUFFER
					shadow = step( depth, shadowCoord.z );
				#else
					shadow = step( shadowCoord.z, depth );
				#endif
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#endif
	#if NUM_SUN_LIGHT_SHADOWS > 0
		float getSunShadow(
			#if defined( SHADOWMAP_TYPE_PCF )
				sampler2DShadow shadowMap,
			#else
				sampler2D shadowMap,
			#endif
			SunLightShadow sunLightShadow,
			int shadowIndex
		) {
			vec4 shadowWorldPosition = vec4( vSunShadowWorldPosition.xyz + vSunShadowWorldNormal * sunLightShadow.shadowNormalBias, 1.0 );
			float viewDepth = vSunShadowWorldPosition.w;
			int cascadeOffset = shadowIndex * SUN_LIGHT_CASCADES;
			float shadow = 1.0;
			for ( int i = SUN_LIGHT_CASCADES - 1; i >= 0; i -- ) {
				vec4 cascade = sunShadowCascade[ cascadeOffset + i ];
				if ( viewDepth >= cascade.x && viewDepth < cascade.y ) {
					float cascadeShadow = getShadow(
						shadowMap,
						sunLightShadow.shadowMapSize,
						sunLightShadow.shadowIntensity,
						sunLightShadow.shadowBias,
						sunLightShadow.shadowRadius,
						sunShadowMatrix[ cascadeOffset + i ] * shadowWorldPosition
					);
					shadow = mix( cascadeShadow, shadow, smoothstep( cascade.z, cascade.y, viewDepth ) );
				}
			}
			return shadow;
		}
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
	#if defined( SHADOWMAP_TYPE_PCF )
	float getPointShadow( samplerCubeShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		vec3 bd3D = normalize( lightToPosition );
		vec3 absVec = abs( lightToPosition );
		float viewSpaceZ = max( max( absVec.x, absVec.y ), absVec.z );
		if ( viewSpaceZ - shadowCameraFar <= 0.0 && viewSpaceZ - shadowCameraNear >= 0.0 ) {
			float lightDistance = length( lightToPosition );
			float depthRange = shadowCameraFar - shadowCameraNear;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				float depthA = - shadowCameraNear / depthRange - shadowBias;
				float depthB = shadowCameraNear * shadowCameraFar / ( depthRange * lightDistance );
			#else
				float depthA = shadowCameraFar / depthRange + shadowBias;
				float depthB = - shadowCameraNear * shadowCameraFar / ( depthRange * lightDistance );
			#endif
			float texelSize = shadowRadius / shadowMapSize.x;
			vec3 absDir = abs( bd3D );
			vec3 tangent = absDir.x > absDir.z ? vec3( 0.0, 1.0, 0.0 ) : vec3( 1.0, 0.0, 0.0 );
			tangent = normalize( cross( bd3D, tangent ) );
			vec3 bitangent = cross( bd3D, tangent );
			float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
			shadow = 0.0;
			for ( int i = 0; i < 5; i ++ ) {
				vec2 offset = vogelDiskSample( i, 5, phi );
				vec3 direction = bd3D + ( tangent * offset.x + bitangent * offset.y ) * texelSize;
				vec3 absDirection = abs( direction );
				float dp = depthA + depthB / max( max( absDirection.x, absDirection.y ), absDirection.z );
				shadow += texture( shadowMap, vec4( direction, dp ) );
			}
			shadow *= 0.2;
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	#elif defined( SHADOWMAP_TYPE_BASIC )
	float getPointShadow( samplerCube shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		vec3 absVec = abs( lightToPosition );
		float viewSpaceZ = max( max( absVec.x, absVec.y ), absVec.z );
		if ( viewSpaceZ - shadowCameraFar <= 0.0 && viewSpaceZ - shadowCameraNear >= 0.0 ) {
			float dp = ( shadowCameraFar * ( viewSpaceZ - shadowCameraNear ) ) / ( viewSpaceZ * ( shadowCameraFar - shadowCameraNear ) );
			dp += shadowBias;
			vec3 bd3D = normalize( lightToPosition );
			float depth = textureCube( shadowMap, bd3D ).r;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				depth = 1.0 - depth;
			#endif
			shadow = step( dp, depth );
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	#endif
	#endif
#endif~#if NUM_SPOT_LIGHT_COORDS > 0
	uniform mat4 spotLightMatrix[ NUM_SPOT_LIGHT_COORDS ];
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
		varying vec4 vSunShadowWorldPosition;
		varying vec3 vSunShadowWorldNormal;
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ];
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		uniform mat4 pointShadowMatrix[ NUM_POINT_LIGHT_SHADOWS ];
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
#endif~#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_SUN_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
	#ifdef HAS_NORMAL
		vec3 shadowWorldNormal = transformNormalByInverseViewMatrix( transformedNormal, viewMatrix );
	#else
		vec3 shadowWorldNormal = vec3( 0.0 );
	#endif
	vec4 shadowWorldPosition;
#endif
#if defined( USE_SHADOWMAP )
	#if NUM_SUN_LIGHT_SHADOWS > 0
		vSunShadowWorldPosition = vec4( worldPosition.xyz, - mvPosition.z );
		vSunShadowWorldNormal = shadowWorldNormal;
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias, 0 );
			vDirectionalShadowCoord[ i ] = directionalShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * pointLightShadows[ i ].shadowNormalBias, 0 );
			vPointShadowCoord[ i ] = pointShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
#endif
#if NUM_SPOT_LIGHT_COORDS > 0
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_COORDS; i ++ ) {
		shadowWorldPosition = worldPosition;
		#if ( defined( USE_SHADOWMAP ) && UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
			shadowWorldPosition.xyz += shadowWorldNormal * spotLightShadows[ i ].shadowNormalBias;
		#endif
		vSpotLightCoord[ i ] = spotLightMatrix[ i ] * shadowWorldPosition;
	}
	#pragma unroll_loop_end
#endif~float getShadowMask() {
	float shadow = 1.0;
	#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
	SunLightShadow sunLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SUN_LIGHT_SHADOWS; i ++ ) {
		sunLight = sunLightShadows[ i ];
		shadow *= receiveShadow ? getSunShadow( sunShadowMap[ i ], sunLight, UNROLLED_LOOP_INDEX ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
		directionalLight = directionalLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( directionalShadowMap[ i ], directionalLight.shadowMapSize, directionalLight.shadowIntensity, directionalLight.shadowBias, directionalLight.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_SHADOWS; i ++ ) {
		spotLight = spotLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( spotShadowMap[ i ], spotLight.shadowMapSize, spotLight.shadowIntensity, spotLight.shadowBias, spotLight.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0 && ( defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_BASIC ) )
	PointLightShadow pointLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
		pointLight = pointLightShadows[ i ];
		shadow *= receiveShadow ? getPointShadow( pointShadowMap[ i ], pointLight.shadowMapSize, pointLight.shadowIntensity, pointLight.shadowBias, pointLight.shadowRadius, vPointShadowCoord[ i ], pointLight.shadowCameraNear, pointLight.shadowCameraFar ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#endif
	return shadow;
}~#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif~#ifdef USE_SKINNING
	uniform mat4 bindMatrix;
	uniform mat4 bindMatrixInverse;
	uniform highp sampler2D boneTexture;
	mat4 getBoneMatrix( const in float i ) {
		int size = textureSize( boneTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( boneTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( boneTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( boneTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( boneTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
#endif~#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif~#ifdef USE_SKINNING
	mat4 skinMatrix = mat4( 0.0 );
	skinMatrix += skinWeight.x * boneMatX;
	skinMatrix += skinWeight.y * boneMatY;
	skinMatrix += skinWeight.z * boneMatZ;
	skinMatrix += skinWeight.w * boneMatW;
	skinMatrix = bindMatrixInverse * skinMatrix * bindMatrix;
	objectNormal = vec4( skinMatrix * vec4( objectNormal, 0.0 ) ).xyz;
	#ifdef USE_TANGENT
		objectTangent = vec4( skinMatrix * vec4( objectTangent, 0.0 ) ).xyz;
	#endif
#endif~float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif~#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif~#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif~#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
uniform float toneMappingExposure;
vec3 LinearToneMapping( vec3 color ) {
	return saturate( toneMappingExposure * color );
}
vec3 ReinhardToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	return saturate( color / ( vec3( 1.0 ) + color ) );
}
vec3 CineonToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	color = max( vec3( 0.0 ), color - 0.004 );
	return pow( ( color * ( 6.2 * color + 0.5 ) ) / ( color * ( 6.2 * color + 1.7 ) + 0.06 ), vec3( 2.2 ) );
}
vec3 RRTAndODTFit( vec3 v ) {
	vec3 a = v * ( v + 0.0245786 ) - 0.000090537;
	vec3 b = v * ( 0.983729 * v + 0.4329510 ) + 0.238081;
	return a / b;
}
vec3 ACESFilmicToneMapping( vec3 color ) {
	const mat3 ACESInputMat = mat3(
		vec3( 0.59719, 0.07600, 0.02840 ),		vec3( 0.35458, 0.90834, 0.13383 ),
		vec3( 0.04823, 0.01566, 0.83777 )
	);
	const mat3 ACESOutputMat = mat3(
		vec3(  1.60475, -0.10208, -0.00327 ),		vec3( -0.53108,  1.10813, -0.07276 ),
		vec3( -0.07367, -0.00605,  1.07602 )
	);
	color *= toneMappingExposure / 0.6;
	color = ACESInputMat * color;
	color = RRTAndODTFit( color );
	color = ACESOutputMat * color;
	return saturate( color );
}
const mat3 LINEAR_REC2020_TO_LINEAR_SRGB = mat3(
	vec3( 1.6605, - 0.1246, - 0.0182 ),
	vec3( - 0.5876, 1.1329, - 0.1006 ),
	vec3( - 0.0728, - 0.0083, 1.1187 )
);
const mat3 LINEAR_SRGB_TO_LINEAR_REC2020 = mat3(
	vec3( 0.6274, 0.0691, 0.0164 ),
	vec3( 0.3293, 0.9195, 0.0880 ),
	vec3( 0.0433, 0.0113, 0.8956 )
);
vec3 agxDefaultContrastApprox( vec3 x ) {
	vec3 x2 = x * x;
	vec3 x4 = x2 * x2;
	return + 15.5 * x4 * x2
		- 40.14 * x4 * x
		+ 31.96 * x4
		- 6.868 * x2 * x
		+ 0.4298 * x2
		+ 0.1191 * x
		- 0.00232;
}
vec3 AgXToneMapping( vec3 color ) {
	const mat3 AgXInsetMatrix = mat3(
		vec3( 0.856627153315983, 0.137318972929847, 0.11189821299995 ),
		vec3( 0.0951212405381588, 0.761241990602591, 0.0767994186031903 ),
		vec3( 0.0482516061458583, 0.101439036467562, 0.811302368396859 )
	);
	const mat3 AgXOutsetMatrix = mat3(
		vec3( 1.1271005818144368, - 0.1413297634984383, - 0.14132976349843826 ),
		vec3( - 0.11060664309660323, 1.157823702216272, - 0.11060664309660294 ),
		vec3( - 0.016493938717834573, - 0.016493938717834257, 1.2519364065950405 )
	);
	const float AgxMinEv = - 12.47393;	const float AgxMaxEv = 4.026069;
	color *= toneMappingExposure;
	color = LINEAR_SRGB_TO_LINEAR_REC2020 * color;
	color = AgXInsetMatrix * color;
	color = max( color, 1e-10 );	color = log2( color );
	color = ( color - AgxMinEv ) / ( AgxMaxEv - AgxMinEv );
	color = clamp( color, 0.0, 1.0 );
	color = agxDefaultContrastApprox( color );
	color = AgXOutsetMatrix * color;
	color = pow( max( vec3( 0.0 ), color ), vec3( 2.2 ) );
	color = LINEAR_REC2020_TO_LINEAR_SRGB * color;
	color = clamp( color, 0.0, 1.0 );
	return color;
}
vec3 NeutralToneMapping( vec3 color ) {
	const float StartCompression = 0.8 - 0.04;
	const float Desaturation = 0.15;
	color *= toneMappingExposure;
	float x = min( color.r, min( color.g, color.b ) );
	float offset = x < 0.08 ? x - 6.25 * x * x : 0.04;
	color -= offset;
	float peak = max( color.r, max( color.g, color.b ) );
	if ( peak < StartCompression ) return color;
	float d = 1. - StartCompression;
	float newPeak = 1. - d * d / ( peak + d - StartCompression );
	color *= newPeak / peak;
	float g = 1. - 1. / ( Desaturation * ( peak - newPeak ) + 1. );
	return mix( color, vec3( newPeak ), g );
}
vec3 CustomToneMapping( vec3 color ) { return color; }~#ifdef USE_TRANSMISSION
	material.transmission = transmission;
	material.transmissionAlpha = 1.0;
	material.thickness = thickness;
	material.attenuationDistance = attenuationDistance;
	material.attenuationColor = attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		material.transmission *= texture2D( transmissionMap, vTransmissionMapUv ).r;
	#endif
	#ifdef USE_THICKNESSMAP
		material.thickness *= texture2D( thicknessMap, vThicknessMapUv ).g;
	#endif
	vec3 pos = vWorldPosition;
	vec3 v = normalize( cameraPosition - pos );
	vec3 n = transformNormalByInverseViewMatrix( normal, viewMatrix );
	vec4 transmitted = getIBLVolumeRefraction(
		n, v, material.roughness, material.diffuseContribution, material.specularColorBlended, material.specularF90,
		pos, modelMatrix, viewMatrix, projectionMatrix, material.dispersion, material.ior, material.thickness,
		material.attenuationColor, material.attenuationDistance );
	material.transmissionAlpha = mix( material.transmissionAlpha, transmitted.a, material.transmission );
	totalDiffuse = mix( totalDiffuse, transmitted.rgb, material.transmission );
#endif~#ifdef USE_TRANSMISSION
	uniform float transmission;
	uniform float thickness;
	uniform float attenuationDistance;
	uniform vec3 attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		uniform sampler2D transmissionMap;
	#endif
	#ifdef USE_THICKNESSMAP
		uniform sampler2D thicknessMap;
	#endif
	uniform vec2 transmissionSamplerSize;
	uniform sampler2D transmissionSamplerMap;
	uniform mat4 modelMatrix;
	uniform mat4 projectionMatrix;
	varying vec3 vWorldPosition;
	float w0( float a ) {
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - a + 3.0 ) - 3.0 ) + 1.0 );
	}
	float w1( float a ) {
		return ( 1.0 / 6.0 ) * ( a *  a * ( 3.0 * a - 6.0 ) + 4.0 );
	}
	float w2( float a ){
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - 3.0 * a + 3.0 ) + 3.0 ) + 1.0 );
	}
	float w3( float a ) {
		return ( 1.0 / 6.0 ) * ( a * a * a );
	}
	float g0( float a ) {
		return w0( a ) + w1( a );
	}
	float g1( float a ) {
		return w2( a ) + w3( a );
	}
	float h0( float a ) {
		return - 1.0 + w1( a ) / ( w0( a ) + w1( a ) );
	}
	float h1( float a ) {
		return 1.0 + w3( a ) / ( w2( a ) + w3( a ) );
	}
	vec4 bicubic( sampler2D tex, vec2 uv, vec4 texelSize, float lod ) {
		uv = uv * texelSize.zw + 0.5;
		vec2 iuv = floor( uv );
		vec2 fuv = fract( uv );
		float g0x = g0( fuv.x );
		float g1x = g1( fuv.x );
		float h0x = h0( fuv.x );
		float h1x = h1( fuv.x );
		float h0y = h0( fuv.y );
		float h1y = h1( fuv.y );
		vec2 p0 = ( vec2( iuv.x + h0x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p1 = ( vec2( iuv.x + h1x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p2 = ( vec2( iuv.x + h0x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		vec2 p3 = ( vec2( iuv.x + h1x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		return g0( fuv.y ) * ( g0x * textureLod( tex, p0, lod ) + g1x * textureLod( tex, p1, lod ) ) +
			g1( fuv.y ) * ( g0x * textureLod( tex, p2, lod ) + g1x * textureLod( tex, p3, lod ) );
	}
	vec4 textureBicubic( sampler2D sampler, vec2 uv, float lod ) {
		vec2 fLodSize = vec2( textureSize( sampler, int( lod ) ) );
		vec2 cLodSize = vec2( textureSize( sampler, int( lod + 1.0 ) ) );
		vec2 fLodSizeInv = 1.0 / fLodSize;
		vec2 cLodSizeInv = 1.0 / cLodSize;
		vec4 fSample = bicubic( sampler, uv, vec4( fLodSizeInv, fLodSize ), floor( lod ) );
		vec4 cSample = bicubic( sampler, uv, vec4( cLodSizeInv, cLodSize ), ceil( lod ) );
		return mix( fSample, cSample, fract( lod ) );
	}
	vec3 getVolumeTransmissionRay( const in vec3 n, const in vec3 v, const in float thickness, const in float ior, const in mat4 modelMatrix ) {
		vec3 refractionVector = refract( - v, normalize( n ), 1.0 / ior );
		vec3 modelScale;
		modelScale.x = length( vec3( modelMatrix[ 0 ].xyz ) );
		modelScale.y = length( vec3( modelMatrix[ 1 ].xyz ) );
		modelScale.z = length( vec3( modelMatrix[ 2 ].xyz ) );
		return normalize( refractionVector ) * thickness * modelScale;
	}
	float applyIorToRoughness( const in float roughness, const in float ior ) {
		return roughness * clamp( ior * 2.0 - 2.0, 0.0, 1.0 );
	}
	vec4 getTransmissionSample( const in vec2 fragCoord, const in float roughness, const in float ior ) {
		float lod = log2( transmissionSamplerSize.x ) * applyIorToRoughness( roughness, ior );
		return textureBicubic( transmissionSamplerMap, fragCoord.xy, lod );
	}
	vec3 volumeAttenuation( const in float transmissionDistance, const in vec3 attenuationColor, const in float attenuationDistance ) {
		if ( isinf( attenuationDistance ) ) {
			return vec3( 1.0 );
		} else {
			vec3 attenuationCoefficient = -log( attenuationColor ) / attenuationDistance;
			vec3 transmittance = exp( - attenuationCoefficient * transmissionDistance );			return transmittance;
		}
	}
	vec4 getIBLVolumeRefraction( const in vec3 n, const in vec3 v, const in float roughness, const in vec3 diffuseColor,
		const in vec3 specularColor, const in float specularF90, const in vec3 position, const in mat4 modelMatrix,
		const in mat4 viewMatrix, const in mat4 projMatrix, const in float dispersion, const in float ior, const in float thickness,
		const in vec3 attenuationColor, const in float attenuationDistance ) {
		vec4 transmittedLight;
		vec3 transmittance;
		#ifdef USE_DISPERSION
			float halfSpread = ( ior - 1.0 ) * 0.025 * dispersion;
			vec3 iors = vec3( ior - halfSpread, ior, ior + halfSpread );
			for ( int i = 0; i < 3; i ++ ) {
				vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, iors[ i ], modelMatrix );
				vec3 refractedRayExit = position + transmissionRay;
				vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
				vec2 refractionCoords = ndcPos.xy / ndcPos.w;
				refractionCoords += 1.0;
				refractionCoords /= 2.0;
				vec4 transmissionSample = getTransmissionSample( refractionCoords, roughness, iors[ i ] );
				transmittedLight[ i ] = transmissionSample[ i ];
				transmittedLight.a += transmissionSample.a;
				transmittance[ i ] = diffuseColor[ i ] * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance )[ i ];
			}
			transmittedLight.a /= 3.0;
		#else
			vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, ior, modelMatrix );
			vec3 refractedRayExit = position + transmissionRay;
			vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
			vec2 refractionCoords = ndcPos.xy / ndcPos.w;
			refractionCoords += 1.0;
			refractionCoords /= 2.0;
			transmittedLight = getTransmissionSample( refractionCoords, roughness, ior );
			transmittance = diffuseColor * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance );
		#endif
		vec3 attenuatedColor = transmittance * transmittedLight.rgb;
		vec3 F = EnvironmentBRDF( n, v, specularColor, specularF90, roughness );
		float transmittanceFactor = ( transmittance.r + transmittance.g + transmittance.b ) / 3.0;
		return vec4( ( 1.0 - F ) * attenuatedColor, 1.0 - ( 1.0 - transmittedLight.a ) * transmittanceFactor );
	}
#endif~#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	varying vec2 vDiffuseRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_SPECULARMAP
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif~#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	uniform mat3 mapTransform;
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	uniform mat3 alphaMapTransform;
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	uniform mat3 lightMapTransform;
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	uniform mat3 aoMapTransform;
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	uniform mat3 bumpMapTransform;
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	uniform mat3 normalMapTransform;
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_DISPLACEMENTMAP
	uniform mat3 displacementMapTransform;
	varying vec2 vDisplacementMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	uniform mat3 emissiveMapTransform;
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	uniform mat3 metalnessMapTransform;
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	uniform mat3 roughnessMapTransform;
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	uniform mat3 diffuseRoughnessMapTransform;
	varying vec2 vDiffuseRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	uniform mat3 anisotropyMapTransform;
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	uniform mat3 clearcoatMapTransform;
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform mat3 clearcoatNormalMapTransform;
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform mat3 clearcoatRoughnessMapTransform;
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	uniform mat3 sheenColorMapTransform;
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	uniform mat3 sheenRoughnessMapTransform;
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	uniform mat3 iridescenceMapTransform;
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform mat3 iridescenceThicknessMapTransform;
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SPECULARMAP
	uniform mat3 specularMapTransform;
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	uniform mat3 specularColorMapTransform;
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	uniform mat3 specularIntensityMapTransform;
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif~#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	vUv = vec3( uv, 1 ).xy;
#endif
#ifdef USE_MAP
	vMapUv = ( mapTransform * vec3( MAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ALPHAMAP
	vAlphaMapUv = ( alphaMapTransform * vec3( ALPHAMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_LIGHTMAP
	vLightMapUv = ( lightMapTransform * vec3( LIGHTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_AOMAP
	vAoMapUv = ( aoMapTransform * vec3( AOMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_BUMPMAP
	vBumpMapUv = ( bumpMapTransform * vec3( BUMPMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_NORMALMAP
	vNormalMapUv = ( normalMapTransform * vec3( NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DISPLACEMENTMAP
	vDisplacementMapUv = ( displacementMapTransform * vec3( DISPLACEMENTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_EMISSIVEMAP
	vEmissiveMapUv = ( emissiveMapTransform * vec3( EMISSIVEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_METALNESSMAP
	vMetalnessMapUv = ( metalnessMapTransform * vec3( METALNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ROUGHNESSMAP
	vRoughnessMapUv = ( roughnessMapTransform * vec3( ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	vDiffuseRoughnessMapUv = ( diffuseRoughnessMapTransform * vec3( DIFFUSE_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ANISOTROPYMAP
	vAnisotropyMapUv = ( anisotropyMapTransform * vec3( ANISOTROPYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOATMAP
	vClearcoatMapUv = ( clearcoatMapTransform * vec3( CLEARCOATMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	vClearcoatNormalMapUv = ( clearcoatNormalMapTransform * vec3( CLEARCOAT_NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	vClearcoatRoughnessMapUv = ( clearcoatRoughnessMapTransform * vec3( CLEARCOAT_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCEMAP
	vIridescenceMapUv = ( iridescenceMapTransform * vec3( IRIDESCENCEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	vIridescenceThicknessMapUv = ( iridescenceThicknessMapTransform * vec3( IRIDESCENCE_THICKNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_COLORMAP
	vSheenColorMapUv = ( sheenColorMapTransform * vec3( SHEEN_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	vSheenRoughnessMapUv = ( sheenRoughnessMapTransform * vec3( SHEEN_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULARMAP
	vSpecularMapUv = ( specularMapTransform * vec3( SPECULARMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_COLORMAP
	vSpecularColorMapUv = ( specularColorMapTransform * vec3( SPECULAR_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	vSpecularIntensityMapUv = ( specularIntensityMapTransform * vec3( SPECULAR_INTENSITYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_TRANSMISSIONMAP
	vTransmissionMapUv = ( transmissionMapTransform * vec3( TRANSMISSIONMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_THICKNESSMAP
	vThicknessMapUv = ( thicknessMapTransform * vec3( THICKNESSMAP_UV, 1 ) ).xy;
#endif~#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif~varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}~uniform sampler2D t2D;
uniform float backgroundIntensity;
varying vec2 vUv;
void main() {
	vec4 texColor = texture2D( t2D, vUv );
	#ifdef DECODE_VIDEO_TEXTURE
		texColor = vec4( mix( pow( texColor.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), texColor.rgb * 0.0773993808, vec3( lessThanEqual( texColor.rgb, vec3( 0.04045 ) ) ) ), texColor.w );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}~varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}~uniform float backgroundBlurriness;
uniform float backgroundIntensity;
uniform mat3 backgroundRotation;
varying vec3 vWorldDirection;
#include <envmap_common_pars_fragment>
void main() {
	#ifdef ENVMAP_TYPE_PMREM
		vec4 texColor = textureLod( envMap, backgroundRotation * vWorldDirection, roughnessToMip( backgroundBlurriness ) );
	#else
		vec4 texColor = textureCube( envMap, backgroundRotation * vWorldDirection );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}~varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}~uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}~#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
varying vec2 vHighPrecisionZW;
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vHighPrecisionZW = gl_Position.zw;
}~#if DEPTH_PACKING == 3200
	uniform float opacity;
#endif
#include <common>
#include <packing>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
varying vec2 vHighPrecisionZW;
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#if DEPTH_PACKING == 3200
		diffuseColor.a = opacity;
	#endif
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <logdepthbuf_fragment>
	#ifdef USE_REVERSED_DEPTH_BUFFER
		float fragCoordZ = vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ];
	#else
		float fragCoordZ = 0.5 * vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ] + 0.5;
	#endif
	#if DEPTH_PACKING == 3200
		gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity );
	#elif DEPTH_PACKING == 3201
		gl_FragColor = packDepthToRGBA( fragCoordZ );
	#elif DEPTH_PACKING == 3202
		gl_FragColor = vec4( packDepthToRGB( fragCoordZ ), 1.0 );
	#elif DEPTH_PACKING == 3203
		gl_FragColor = vec4( packDepthToRG( fragCoordZ ), 0.0, 1.0 );
	#endif
}~#define DISTANCE
varying vec3 vWorldPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <worldpos_vertex>
	#include <clipping_planes_vertex>
	vWorldPosition = worldPosition.xyz;
}~#define DISTANCE
uniform vec3 referencePosition;
uniform float nearDistance;
uniform float farDistance;
varying vec3 vWorldPosition;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	float dist = length( vWorldPosition - referencePosition );
	dist = ( dist - nearDistance ) / ( farDistance - nearDistance );
	dist = saturate( dist );
	gl_FragColor = vec4( dist, 0.0, 0.0, 1.0 );
}~varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}~uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}~uniform float scale;
attribute float lineDistance;
varying float vLineDistance;
#include <common>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	vLineDistance = scale * lineDistance;
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}~uniform vec3 diffuse;
uniform float opacity;
uniform float dashSize;
uniform float totalSize;
varying float vLineDistance;
#include <common>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	if ( mod( vLineDistance, totalSize ) > dashSize ) {
		discard;
	}
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}~#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#if defined ( USE_ENVMAP ) || defined ( USE_SKINNING )
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinbase_vertex>
		#include <skinnormal_vertex>
		#include <defaultnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <fog_vertex>
}~uniform vec3 diffuse;
uniform float opacity;
#ifndef FLAT_SHADED
	varying vec3 vNormal;
#endif
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		reflectedLight.indirectDiffuse += lightMapTexel.rgb * lightMapIntensity * RECIPROCAL_PI;
	#else
		reflectedLight.indirectDiffuse += vec3( 1.0 );
	#endif
	#include <aomap_fragment>
	reflectedLight.indirectDiffuse *= diffuseColor.rgb;
	vec3 outgoingLight = reflectedLight.indirectDiffuse;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}~#define LAMBERT
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}~#define LAMBERT
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_lambert_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_lambert_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}~#define MATCAP
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <displacementmap_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
	vViewPosition = - mvPosition.xyz;
}~#define MATCAP
uniform vec3 diffuse;
uniform float opacity;
uniform sampler2D matcap;
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	vec3 viewDir = normalize( vViewPosition );
	vec3 x = normalize( vec3( viewDir.z, 0.0, - viewDir.x ) );
	vec3 y = cross( viewDir, x );
	vec2 uv = vec2( dot( x, normal ), dot( y, normal ) ) * 0.495 + 0.5;
	#ifdef USE_MATCAP
		vec4 matcapColor = texture2D( matcap, uv );
	#else
		vec4 matcapColor = vec4( vec3( mix( 0.2, 0.8, uv.y ) ), 1.0 );
	#endif
	vec3 outgoingLight = diffuseColor.rgb * matcapColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}~#define NORMAL
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	vViewPosition = - mvPosition.xyz;
#endif
}~#define NORMAL
uniform float opacity;
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <uv_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 0.0, 0.0, 0.0, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	gl_FragColor = vec4( normalize( normal ) * 0.5 + 0.5, diffuseColor.a );
	#ifdef OPAQUE
		gl_FragColor.a = 1.0;
	#endif
}~#define PHONG
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}~#define PHONG
uniform vec3 diffuse;
uniform vec3 emissive;
uniform vec3 specular;
uniform float shininess;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_phong_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_phong_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + reflectedLight.directSpecular + reflectedLight.indirectSpecular + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}~#define STANDARD
varying vec3 vViewPosition;
#ifdef USE_TRANSMISSION
	varying vec3 vWorldPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
#ifdef USE_TRANSMISSION
	vWorldPosition = worldPosition.xyz;
#endif
}~#define STANDARD
#ifdef PHYSICAL
	#define IOR
	#define USE_SPECULAR
#endif
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float roughness;
uniform float metalness;
uniform float opacity;
#ifdef IOR
	uniform float ior;
#endif
#ifdef USE_SPECULAR
	uniform float specularIntensity;
	uniform vec3 specularColor;
	#ifdef USE_SPECULAR_COLORMAP
		uniform sampler2D specularColorMap;
	#endif
	#ifdef USE_SPECULAR_INTENSITYMAP
		uniform sampler2D specularIntensityMap;
	#endif
#endif
#ifdef USE_CLEARCOAT
	uniform float clearcoat;
	uniform float clearcoatRoughness;
#endif
#ifdef USE_DIFFUSE_ROUGHNESS
	uniform float diffuseRoughness;
	#ifdef USE_DIFFUSE_ROUGHNESSMAP
		uniform sampler2D diffuseRoughnessMap;
	#endif
#endif
#ifdef USE_DISPERSION
	uniform float dispersion;
#endif
#ifdef USE_RETROREFLECTION
	uniform float retroreflectivity;
#endif
#ifdef USE_IRIDESCENCE
	uniform float iridescence;
	uniform float iridescenceIOR;
	uniform float iridescenceThicknessMinimum;
	uniform float iridescenceThicknessMaximum;
#endif
#ifdef USE_SHEEN
	uniform vec3 sheenColor;
	uniform float sheenRoughness;
	#ifdef USE_SHEEN_COLORMAP
		uniform sampler2D sheenColorMap;
	#endif
	#ifdef USE_SHEEN_ROUGHNESSMAP
		uniform sampler2D sheenRoughnessMap;
	#endif
#endif
#ifdef USE_ANISOTROPY
	uniform vec2 anisotropyVector;
	#ifdef USE_ANISOTROPYMAP
		uniform sampler2D anisotropyMap;
	#endif
#endif
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <iridescence_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_physical_pars_fragment>
#include <transmission_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <clearcoat_pars_fragment>
#include <iridescence_pars_fragment>
#include <roughnessmap_pars_fragment>
#include <metalnessmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <roughnessmap_fragment>
	#include <metalnessmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <clearcoat_normal_fragment_begin>
	#include <clearcoat_normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_physical_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
	vec3 totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
	#include <transmission_fragment>
	vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;
	#ifdef USE_SHEEN
 
		outgoingLight = outgoingLight + sheenSpecularDirect + sheenSpecularIndirect;
 
 	#endif
	#ifdef USE_CLEARCOAT
		float dotNVcc = saturate( dot( geometryClearcoatNormal, geometryViewDir ) );
		vec3 Fcc = F_Schlick( material.clearcoatF0, material.clearcoatF90, dotNVcc );
		outgoingLight = outgoingLight * ( 1.0 - material.clearcoat * Fcc ) + ( clearcoatSpecularDirect + clearcoatSpecularIndirect ) * material.clearcoat;
	#endif
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}~#define TOON
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}~#define TOON
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <gradientmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_toon_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_toon_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}~uniform float size;
uniform float scale;
#include <common>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
#ifdef USE_POINTS_UV
	varying vec2 vUv;
	uniform mat3 uvTransform;
#endif
void main() {
	#ifdef USE_POINTS_UV
		vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	#endif
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	gl_PointSize = size;
	#ifdef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) gl_PointSize *= ( scale / - mvPosition.z );
	#endif
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <fog_vertex>
}~uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <color_pars_fragment>
#include <map_particle_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_particle_fragment>
	#include <color_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}~#include <common>
#include <batching_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <shadowmap_pars_vertex>
void main() {
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}~uniform vec3 color;
uniform float opacity;
#include <common>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <logdepthbuf_pars_fragment>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
void main() {
	#include <logdepthbuf_fragment>
	gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}~uniform float rotation;
uniform vec2 center;
#include <common>
#include <uv_pars_vertex>
#include <fog_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	vec4 mvPosition = modelViewMatrix[ 3 ];
	vec2 scale = vec2( length( modelMatrix[ 0 ].xyz ), length( modelMatrix[ 1 ].xyz ) );
	#ifndef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) scale *= - mvPosition.z;
	#endif
	vec2 alignedPosition = ( position.xy - ( center - vec2( 0.5 ) ) ) * scale;
	vec2 rotatedPosition;
	rotatedPosition.x = cos( rotation ) * alignedPosition.x - sin( rotation ) * alignedPosition.y;
	rotatedPosition.y = sin( rotation ) * alignedPosition.x + cos( rotation ) * alignedPosition.y;
	mvPosition.xy += rotatedPosition;
	gl_Position = projectionMatrix * mvPosition;
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}~uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
}`),lr={common:{diffuse:{value:new bg(1,1,1)},opacity:{value:1},map:{value:null},mapTransform:{value:new da(void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0)},alphaMap:{value:null},alphaMapTransform:{value:new da(void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0)},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new da(void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0)}},envmap:{envMap:{value:null},envMapRotation:{value:new da(void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0)},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98},dfgLUT:{value:null}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new da(void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0)}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new da(void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0)}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new da(void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0)},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new da(void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0)},normalScale:{value:new S(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new da(void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0)},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new da(void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0)}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new da(void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0)}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new da(void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0)}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new bg(1,1,1)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},sunLights:{value:[],properties:{direction:{},color:{}}},sunLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},sunShadowMatrix:{value:[]},sunShadowCascade:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null},probesSH:{value:[]},probesMin:{value:[]},probesMax:{value:[]},probesResolution:{value:[]}},points:{diffuse:{value:new bg(1,1,1)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new da(void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0)},alphaTest:{value:0},uvTransform:{value:new da(void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0)}},sprite:{diffuse:{value:new bg(1,1,1)},opacity:{value:1},center:{value:new S(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new da(void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0)},alphaMap:{value:null},alphaMapTransform:{value:new da(void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0)},alphaTest:{value:0}}},mr={uniforms:Uj([lr.common,lr.envmap,lr.aomap,lr.lightmap,lr.emissivemap,lr.bumpmap,lr.normalmap,lr.displacementmap,lr.roughnessmap,lr.metalnessmap,lr.fog,lr.lights,{emissive:{value:new bg(0,0,0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:kr.meshphysical_vert,fragmentShader:kr.meshphysical_frag},nr={basic:{uniforms:Uj([lr.common,lr.specularmap,lr.envmap,lr.aomap,lr.lightmap,lr.fog]),vertexShader:kr.meshbasic_vert,fragmentShader:kr.meshbasic_frag},lambert:{uniforms:Uj([lr.common,lr.specularmap,lr.envmap,lr.aomap,lr.lightmap,lr.emissivemap,lr.bumpmap,lr.normalmap,lr.displacementmap,lr.fog,lr.lights,{emissive:{value:new bg(0,0,0)},envMapIntensity:{value:1}}]),vertexShader:kr.meshlambert_vert,fragmentShader:kr.meshlambert_frag},phong:{uniforms:Uj([lr.common,lr.specularmap,lr.envmap,lr.aomap,lr.lightmap,lr.emissivemap,lr.bumpmap,lr.normalmap,lr.displacementmap,lr.fog,lr.lights,{emissive:{value:new bg(0,0,0)},specular:{value:new bg(1118481,void 0,void 0)},shininess:{value:30},envMapIntensity:{value:1}}]),vertexShader:kr.meshphong_vert,fragmentShader:kr.meshphong_frag},standard:mr,toon:{uniforms:Uj([lr.common,lr.aomap,lr.lightmap,lr.emissivemap,lr.bumpmap,lr.normalmap,lr.displacementmap,lr.gradientmap,lr.fog,lr.lights,{emissive:{value:new bg(0,0,0)}}]),vertexShader:kr.meshtoon_vert,fragmentShader:kr.meshtoon_frag},matcap:{uniforms:Uj([lr.common,lr.bumpmap,lr.normalmap,lr.displacementmap,lr.fog,{matcap:{value:null}}]),vertexShader:kr.meshmatcap_vert,fragmentShader:kr.meshmatcap_frag},points:{uniforms:Uj([lr.points,lr.fog]),vertexShader:kr.points_vert,fragmentShader:kr.points_frag},dashed:{uniforms:Uj([lr.common,lr.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:kr.linedashed_vert,fragmentShader:kr.linedashed_frag},depth:{uniforms:Uj([lr.common,lr.displacementmap]),vertexShader:kr.depth_vert,fragmentShader:kr.depth_frag},normal:{uniforms:Uj([lr.common,lr.bumpmap,lr.normalmap,lr.displacementmap,{opacity:{value:1}}]),vertexShader:kr.meshnormal_vert,fragmentShader:kr.meshnormal_frag},sprite:{uniforms:Uj([lr.sprite,lr.fog]),vertexShader:kr.sprite_vert,fragmentShader:kr.sprite_frag},background:{uniforms:{uvTransform:{value:new da(void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0)},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:kr.background_vert,fragmentShader:kr.background_frag},backgroundCube:{uniforms:{envMap:{value:null},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new da(void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0)}},vertexShader:kr.backgroundCube_vert,fragmentShader:kr.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:kr.cube_vert,fragmentShader:kr.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:kr.equirect_vert,fragmentShader:kr.equirect_frag},distance:{uniforms:Uj([lr.common,lr.displacementmap,{referencePosition:{value:new pe(0,0,0)},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:kr.distance_vert,fragmentShader:kr.distance_frag},shadow:{uniforms:Uj([lr.lights,lr.fog,{color:{value:new bg(0,0,0)},opacity:{value:1}}]),vertexShader:kr.shadow_vert,fragmentShader:kr.shadow_frag},physical:{uniforms:Uj([mr.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new da(void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0)},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new da(void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0)},clearcoatNormalScale:{value:new S(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new da(void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0)},diffuseRoughness:{value:0},diffuseRoughnessMap:{value:null},diffuseRoughnessMapTransform:{value:new da(void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0)},dispersion:{value:0},retroreflectivity:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new da(void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0)},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new da(void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0)},sheen:{value:0},sheenColor:{value:new bg(0,0,0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new da(void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0)},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new da(void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0)},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new da(void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0)},transmissionSamplerSize:{value:new S(0,0)},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new da(void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0)},attenuationDistance:{value:0},attenuationColor:{value:new bg(0,0,0)},specularColor:{value:new bg(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new da(void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0)},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new da(void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0)},anisotropyVector:{value:new S(0,0)},anisotropyMap:{value:null},anisotropyMapTransform:{value:new da(void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0,void 0)}}]),vertexShader:kr.meshphysical_vert,fragmentShader:kr.meshphysical_frag}},rr=ce(),tr=sr.prototype;c(tr,"texture",function(){return this.textures[0]},function(a){this.textures[0]=a});c(tr,"depthTexture",function(){return this._depthTexture},function(a){if(this._depthTexture!==null&&this._depthTexture.renderTarget===this)this._depthTexture.renderTarget=null;if(a!==null&&a.renderTarget===null)a.renderTarget=this;this._depthTexture=a});let zr=ce(),Ar=ce(),Br=ce(),Ir=/[\[\]\.:\/]/g,Jr=/\s/g,Kr=/^((?:[^\[\]\.:\/]+[\/:])*)([^\[\]:\/]+)?(?:\.([^\[\]\.:\/]+)(?:\[(.+)\])?)?\.([^\[\]\.:\/]+)(?:\[(.+)\])?$/,Lr=["material","materials","bones","map"],Mr=Dr,Nr=Mr.prototype;Hr("create",function(a,b,c){return!(a&&a.isAnimationObjectGroup)?new Dr(a,b,c):new this.Composite(a,b,c)});Hr("sanitizeNodeName",a=>a.replace(Jr,"_").replace(Ir,""));Hr("parseTrackName",a=>{let b=Kr.exec(a);if(b===null)throw new Error("THREE.PropertyBinding: Cannot parse trackName: "+a);let c={nodeName:b[2],objectName:b[3],objectIndex:b[4],propertyName:b[5],propertyIndex:b[6]},d=c.nodeName&&c.nodeName.lastIndexOf(".");if(d!==void 0&&d!==-1){let a=c.nodeName.substring(d+1);if(Lr.indexOf(a)!==-1){c.nodeName=c.nodeName.substring(0,d);c.objectName=a}}if(c.propertyName===null||c.propertyName.length===0)throw new Error("THREE.PropertyBinding: can not parse propertyName from trackName: "+a);return c});Hr("findNode",(a,b)=>((a,b)=>{if(b===void 0||b===""||b==="."||b===-1||b===a.name||b===a.uuid)return a;if(a.skeleton){let c=a.skeleton.getBoneByName(b);if(c!==void 0)return c}if(a.children){let c=Er(a.children,b);if(c)return c}return null})(a,b));Mr.Composite=Cr;Nr.BindingType={Direct:0,EntireArray:1,ArrayElement:2,HasFromToArray:3};Nr.Versioning={None:0,NeedsUpdate:1,MatrixWorldNeedsUpdate:2};Nr.GetterByBindingType=[Nr._getValue_direct,Nr._getValue_array,Nr._getValue_arrayElement,Nr._getValue_toArray];Nr.SetterByBindingTypeAndVersioning=[[Nr._setValue_direct,Nr._setValue_direct_setNeedsUpdate,Nr._setValue_direct_setMatrixWorldNeedsUpdate],[Nr._setValue_array,Nr._setValue_array_setNeedsUpdate,Nr._setValue_array_setMatrixWorldNeedsUpdate],[Nr._setValue_arrayElement,Nr._setValue_arrayElement_setNeedsUpdate,Nr._setValue_arrayElement_setMatrixWorldNeedsUpdate],[Nr._setValue_fromArray,Nr._setValue_fromArray_setNeedsUpdate,Nr._setValue_fromArray_setMatrixWorldNeedsUpdate]];let Tr=Y,Yr=new Float32Array(1),Zr=Dr,es=Qi.prototype;c(cs.prototype,"images",function(){return this.image},function(a){this.image=a});let js=Qi.prototype;fs.prototype;let ss=[4,5,5,6,6,8,8,8,10,10,10,10,12,12],ts=[4,4,5,5,6,5,6,8,5,6,8,10,10,12],Os=new bg(void 0,void 0,void 0),Ps=new Oe,Qs=ce(),Rs=null,Ss=new pe,Ts,Us,dt=new pe,et=new pe,ft=new pe,gt=new bg(void 0,void 0,void 0),ht=new bg(void 0,void 0,void 0),it=ce(),jt=ce(),kt="n1 n2 n2 n4 n4 n3 n3 n1 f1 f2 f2 f4 f4 f3 f3 f1 n1 f1 n2 f2 n3 f3 n4 f4 p n1 p n2 p n3 p n4 u1 u2 u2 u3 u3 u1 c t p c cn1 cn2 cn3 cn4 cf1 cf2 cf3 cf4",lt=["c","t","n1","n2","n3","n4","f1","f2","f3","f4","u1","u2","u3","cf1","cf2","cf3","cf4","cn1","cn2","cn3","cn4"],mt=[0,0,0,0,-1,-1,1,-1,-1,1,1,1,-1,-1,1,-1,-1,1,1,1,.7,1.1,-.7,1.1,0,2,-1,0,1,0,0,-1,0,1,-1,0,1,0,0,-1,0,1],nt=null,qt=["4x4","5x4","5x5","6x5","6x6","8x5","8x6","8x8","10x5","10x6","10x8","10x10","12x10","12x12"],Kt=new pe(0,0,0),Lt=new bg(void 0,void 0,void 0),St={type:"move"};b(W,g(),function(){return U(this)});b(we,g(),function(){return se(this)});b(Be,g(),function(){return ze(this)});b(ca,g(),function(){return _(this)});b(oe,g(),function(){return ke(this)});let Tt=pf;b(Tt,"getNormal",qf);b(Tt,"getBarycoord",sf);b(Tt,"containsPoint",tf);b(Tt,"getInterpolation",uf);b(Tt,"getInterpolatedAttribute",wf);b(Tt,"isFrontFacing",xf);b(Wf,"getBasisAt",Xf);b(bg.prototype,g(),function(){return eg(this)});bg.NAMES=fg;Object.defineProperty(Hq,"name",{value:"registerGeometry",configurable:!0});b(Fq,"registerGeometry",Hq);vh.DEFAULT_MATERIAL_NAME="__DEFAULT";let Vt=xh;Ah(Vt,"extractUrlBase",yh);Ah(Vt,"resolveURL",zh);let Wt=Ph;Rh(Wt,"getContext",()=>Qh());Rh(Wt,"setContext",a=>{Sh=a});e(aq,"registerNode",function(a){this.prototype._lightNode=a});let Xt=Wh;ai(Xt,"convertArray",(a,b)=>Xh(a,b));ai(Xt,"isTypedArray",a=>j(a));ai(Xt,"hasTangents",a=>Yh(a));ai(Xt,"getKeyframeOrder",a=>Zh(a));ai(Xt,"sortedArray",(a,b,c)=>$h(a,b,c));ai(Xt,"flattenJSON",(a,b,c,d)=>{_h(a,b,c,d)});ai(Xt,"subclip",(a,b,c,d,e=30)=>{let i=e,f=a.clone();f.name=b;let g=[];for(let a=0;a<f.tracks.length;++a){let l=f.tracks[a],b=l.getValueSize(),m=l.times,n=l.values,o=m.length,h=0;for(let a=0;a<o;++a){let b=m[a]*i;if(!(b<c||b>=d))++h}if(h==0)continue;let p=m.constructor,q=n.constructor,r=p===ci&&q===ci&&b==Math.floor(b),s=r?new p(h):[],t=r?new q(h*b):[],j=0,k=0;for(let a=0;a<o;++a){let e=m[a]*i;if(e<c||e>=d)continue;s[j]=m[a];++j;for(let c=0;c<b;++c){t[k]=n[a*b+c];++k}}l.times=Xh(s,p);l.values=Xh(t,q);g.push(l)}f.tracks=g;let h=1/0;for(let a=0;a<f.tracks.length;++a)if(h>f.tracks[a].times[0])h=f.tracks[a].times[0];for(let a=0;a<f.tracks.length;++a)f.tracks[a].shift(-1*h);f.resetDuration();return f});ai(Xt,"makeClipAdditive",(a,b=0,c,d=30)=>{let e;{let j=c===void 0?a:c,f=d;if(f<=0)f=30;let g=j.tracks.length,h=b/f;for(let b=0;b<g;++b){let m=j.tracks[b],n=m.ValueTypeName;if(n==="bool"||n==="string")continue;let e=a.tracks.find(a=>a.name===m.name&&a.ValueTypeName===n);if(e===void 0)continue;let f=0,g=m.getValueSize();if(m.createInterpolant.isInterpolantFactoryMethodGLTFCubicSpline)f=g/3;let i=0,k=e.getValueSize();if(e.createInterpolant.isInterpolantFactoryMethodGLTFCubicSpline)i=k/3;let o=m.times.length-1,l;if(h<=m.times[0]){let b=g-f;l=m.values.slice(f,b)}else if(h>=m.times[o]){let a=o*g+f,b=a+g-f;l=m.values.slice(a,b)}else{let a=m.createInterpolant();a.evaluate(h);l=a.resultBuffer.slice()}if(n==="quaternion"){let c,b=new Y;(c=l,b).fromArray(c).normalize().conjugate().toArray(l)}let p=e.times.length;for(let a=0;a<p;++a){let b=a*k+i;if(n==="quaternion")Y.multiplyQuaternionsFlat(e.values,b,l,0,e.values,b);else{let a=k-i*2,c=e.values;for(let d=0;d<a;++d)c[b+d]=c[b+d]-l[d]}}}a.blendMode=2501;e=a}return e});xi(zi,"CreateFromMorphTargetSequence",function(a,b,c,d){let f=b.length,e=[];for(let a=0;a<f;++a){let j,k,g=[],h=[];g.push((a+f-1)%f,a,(a+1)%f);h.push(0,1,0);let i=Zh(g);g=$h(g,1,i);h=$h(h,1,i);if(!d&&g[0]===0){g.push(f);h.push(h[0])}e.push((j=new mi(".morphTargetInfluences["+b[a].name+"]",g,h,void 0),(k=1/c,j).scale(k)))}return new this(a,-1,e)});xi(zi,"findByName",(a,b)=>wi(a,b));xi(zi,"CreateClipsFromMorphTargetSequences",function(a,b,c){let e={},f=a.length;for(let b=0;b<f;++b){let d=a[b],c=d.name.match(yi);if(c&&c.length>1){let b=c[1],a=e[b];if(!a){a=[];e[b]=a}a.push(d)}}let d=[];for(let a in e)d.push(this.CreateFromMorphTargetSequence(a,e[a],b,c));return d});let Yt=no;wg(Yt,"area",a=>oo(a));wg(Yt,"isClockWise",a=>oo(a)<0);wg(Yt,"triangulateShape",(a,b)=>{let c;{let d=[];po(a);b.forEach(ro);let e=b.length,f=a.length;for(let a=0;a<e;++a)f=f+b[a].length|0;let g=tn(f*2|0),h=un(e),i=qo(g,0,a),j=a.length;for(let a=0;a<e;++a){h[a]=j;let c=b[a];j=j+c.length|0;i=qo(g,i,c)}let k=xn(i,e),l=vn();for(let a=0;a<k;a=a+3|0)d.push([l[a],l[a+1],l[a+2|0]]);c=d}return c});let Zt=xg;wg(Zt,"toHalfFloat",Gg);wg(Zt,"fromHalfFloat",Hg);wg(Go,"fromJSON",a=>new Go(a.width,a.height,a.widthSegments,a.heightSegments));wg(Ho,"fromJSON",a=>new Ho(a.width,a.height,a.depth,a.widthSegments,a.heightSegments,a.depthSegments));wg(Io,"fromJSON",a=>new Io(a.radius,a.widthSegments,a.heightSegments,a.phiStart,a.phiLength,a.thetaStart,a.thetaLength));wg(Wo,"fromJSON",a=>new Wo(a.radius,a.segments,a.thetaStart,a.thetaLength));wg(Xo,"fromJSON",a=>new Xo(a.innerRadius,a.outerRadius,a.thetaSegments,a.phiSegments,a.thetaStart,a.thetaLength));wg(Yo,"fromJSON",a=>new Yo(a.radiusTop,a.radiusBottom,a.height,a.radialSegments,a.heightSegments,a.openEnded,a.thetaStart,a.thetaLength));wg(Zo,"fromJSON",a=>new Zo(a.radius,a.height,a.radialSegments,a.heightSegments,a.openEnded,a.thetaStart,a.thetaLength));wg($o,"fromJSON",a=>new $o(a.radius,a.tube,a.radialSegments,a.tubularSegments,a.arc,a.thetaStart,a.thetaLength));wg(_o,"fromJSON",a=>new _o(a.radius,a.tube,a.tubularSegments,a.radialSegments,a.p,a.q));wg(dp,"fromJSON",a=>new dp(a.points,a.segments,a.phiStart,a.phiLength));wg(ep,"fromJSON",a=>new ep(a.radius,a.height,a.capSegments,a.radialSegments,a.heightSegments));wg(fp,"fromJSON",a=>new fp(a.vertices,a.indices,a.radius,a.detail));wg(gp,"fromJSON",a=>new gp(a.radius,a.detail));wg(hp,"fromJSON",a=>new hp(a.radius,a.detail));wg(ip,"fromJSON",a=>new ip(a.radius,a.detail));wg(jp,"fromJSON",a=>new jp(a.radius,a.detail));let $t=vp();wg(qp,"fromJSON",a=>new qp(new $t[a.path.type]().fromJSON(a.path),a.tubularSegments,a.radius,a.radialSegments,a.closed));let _t=vp();wg(xp,"fromJSON",(a,b)=>new xp(Ip(a,b),a.curveSegments));wg(yp,"fromJSON",(a,b)=>{let c=Ip(a,b),d=a.options.extrudePath;if(d!==void 0){let b=_t[d.type];a.options.extrudePath=new b().fromJSON(d)}return new yp(c,a.options)});let au=Fi;wg(au,"getDataURL",Hi);wg(au,"sRGBToLinear",Ii);let bu=ls;wg(bu,"contain",ns);wg(bu,"cover",os);wg(bu,"fill",ps);wg(bu,"getByteLength",rs);b(xs.prototype,"copy",function(a,b){wm(this,a,b);this.object=a.object;return this});let cu=(a,b)=>xt(+a,+b);Object.defineProperty(cu,"name",{value:"lodToRoughness",configurable:!0});b(wt,"lodToRoughness",cu);export{P as MathUtils,S as Vector2,pe as Vector3,xe as Vector4,Y as Quaternion,je as Euler,da as Matrix3,be as Matrix4,_e as Plane,Ke as Sphere,Oe as Box3,df as Box2,Ce as Line3,ff as Interpolant,hf as LinearInterpolant,jf as DiscreteInterpolant,kf as CubicInterpolant,lf as BezierInterpolant,of as QuaternionLinearInterpolant,pf as Triangle,If as Ray,Nf as Frustum,Rf as FrustumArray,createCanvasElement,setConsoleFunction,getConsoleFunction,log,warn,error,warnOnce,Tf as Spherical,Uf as Cylindrical,Vf as Matrix2,Wf as SphericalHarmonics3,_f as ColorManagement,bg as Color,ga as REVISION,ha as MOUSE,ia as TOUCH,ja as CullFaceNone,ka as CullFaceBack,la as CullFaceFront,ma as CullFaceFrontBack,na as BasicShadowMap,oa as PCFShadowMap,pa as PCFSoftShadowMap,qa as VSMShadowMap,ra as FrontSide,sa as BackSide,ta as DoubleSide,ua as NoBlending,va as NormalBlending,wa as AdditiveBlending,xa as SubtractiveBlending,ya as MultiplyBlending,za as CustomBlending,Aa as MaterialBlending,Ba as AddEquation,Ca as SubtractEquation,Da as ReverseSubtractEquation,Ea as MinEquation,Fa as MaxEquation,Ga as ZeroFactor,Ha as OneFactor,Ia as SrcColorFactor,Ja as OneMinusSrcColorFactor,Ka as SrcAlphaFactor,La as OneMinusSrcAlphaFactor,Ma as DstAlphaFactor,Na as OneMinusDstAlphaFactor,Oa as DstColorFactor,Pa as OneMinusDstColorFactor,Qa as SrcAlphaSaturateFactor,Ra as ConstantColorFactor,Sa as OneMinusConstantColorFactor,Ta as ConstantAlphaFactor,Ua as OneMinusConstantAlphaFactor,Va as NeverDepth,Wa as AlwaysDepth,Xa as LessDepth,Ya as LessEqualDepth,Za as EqualDepth,$a as GreaterEqualDepth,_a as GreaterDepth,ab as NotEqualDepth,bb as MultiplyOperation,cb as MixOperation,db as AddOperation,eb as NoToneMapping,fb as LinearToneMapping,gb as ReinhardToneMapping,hb as CineonToneMapping,ib as ACESFilmicToneMapping,jb as CustomToneMapping,kb as AgXToneMapping,lb as NeutralToneMapping,mb as AttachedBindMode,nb as DetachedBindMode,ob as UVMapping,pb as CubeReflectionMapping,qb as CubeRefractionMapping,rb as EquirectangularReflectionMapping,sb as EquirectangularRefractionMapping,tb as RepeatWrapping,ub as ClampToEdgeWrapping,vb as MirroredRepeatWrapping,wb as NearestFilter,xb as NearestMipmapNearestFilter,yb as NearestMipMapNearestFilter,zb as NearestMipmapLinearFilter,Ab as NearestMipMapLinearFilter,Bb as LinearFilter,Cb as LinearMipmapNearestFilter,Db as LinearMipMapNearestFilter,Eb as LinearMipmapLinearFilter,Fb as LinearMipMapLinearFilter,Gb as UnsignedByteType,Hb as ByteType,Ib as ShortType,Jb as UnsignedShortType,Kb as IntType,Lb as UnsignedIntType,Mb as FloatType,Nb as HalfFloatType,Ob as UnsignedShort4444Type,Pb as UnsignedShort5551Type,Qb as UnsignedInt248Type,Rb as UnsignedInt5999Type,Sb as UnsignedInt101111Type,Tb as AlphaFormat,Ub as RGBFormat,Vb as RGBAFormat,Wb as DepthFormat,Xb as DepthStencilFormat,Yb as RedFormat,Zb as RedIntegerFormat,$b as RGFormat,_b as RGIntegerFormat,ac as RGBIntegerFormat,bc as RGBAIntegerFormat,cc as RGB_S3TC_DXT1_Format,dc as RGBA_S3TC_DXT1_Format,ec as RGBA_S3TC_DXT3_Format,fc as RGBA_S3TC_DXT5_Format,gc as RGB_PVRTC_4BPPV1_Format,hc as RGB_PVRTC_2BPPV1_Format,ic as RGBA_PVRTC_4BPPV1_Format,jc as RGBA_PVRTC_2BPPV1_Format,kc as RGB_ETC1_Format,lc as RGB_ETC2_Format,mc as RGBA_ETC2_EAC_Format,nc as R11_EAC_Format,oc as SIGNED_R11_EAC_Format,pc as RG11_EAC_Format,qc as SIGNED_RG11_EAC_Format,rc as RGBA_ASTC_4x4_Format,sc as RGBA_ASTC_5x4_Format,tc as RGBA_ASTC_5x5_Format,uc as RGBA_ASTC_6x5_Format,vc as RGBA_ASTC_6x6_Format,wc as RGBA_ASTC_8x5_Format,xc as RGBA_ASTC_8x6_Format,yc as RGBA_ASTC_8x8_Format,zc as RGBA_ASTC_10x5_Format,Ac as RGBA_ASTC_10x6_Format,Bc as RGBA_ASTC_10x8_Format,Cc as RGBA_ASTC_10x10_Format,Dc as RGBA_ASTC_12x10_Format,Ec as RGBA_ASTC_12x12_Format,Fc as RGBA_BPTC_Format,Gc as RGB_BPTC_SIGNED_Format,Hc as RGB_BPTC_UNSIGNED_Format,Ic as RED_RGTC1_Format,Jc as SIGNED_RED_RGTC1_Format,Kc as RED_GREEN_RGTC2_Format,Lc as SIGNED_RED_GREEN_RGTC2_Format,Mc as LoopOnce,Nc as LoopRepeat,Oc as LoopPingPong,Pc as InterpolateDiscrete,Qc as InterpolateLinear,Rc as InterpolateSmooth,Sc as InterpolateBezier,Tc as ZeroCurvatureEnding,Uc as ZeroSlopeEnding,Vc as WrapAroundEnding,Wc as NormalAnimationBlendMode,Xc as AdditiveAnimationBlendMode,Yc as TrianglesDrawMode,Zc as TriangleStripDrawMode,$c as TriangleFanDrawMode,_c as BasicDepthPacking,ad as RGBADepthPacking,bd as RGBDepthPacking,cd as RGDepthPacking,dd as TangentSpaceNormalMap,ed as ObjectSpaceNormalMap,fd as NoColorSpace,gd as SRGBColorSpace,hd as LinearSRGBColorSpace,id as LinearTransfer,jd as SRGBTransfer,kd as NoNormalPacking,ld as NormalRGPacking,md as NormalGAPacking,nd as ZeroStencilOp,od as KeepStencilOp,pd as ReplaceStencilOp,qd as IncrementStencilOp,rd as DecrementStencilOp,sd as IncrementWrapStencilOp,td as DecrementWrapStencilOp,ud as InvertStencilOp,vd as NeverStencilFunc,wd as LessStencilFunc,xd as EqualStencilFunc,yd as LessEqualStencilFunc,zd as GreaterStencilFunc,Ad as NotEqualStencilFunc,Bd as GreaterEqualStencilFunc,Cd as AlwaysStencilFunc,Dd as NeverCompare,Ed as LessCompare,Fd as EqualCompare,Gd as LessEqualCompare,Hd as GreaterCompare,Id as NotEqualCompare,Jd as GreaterEqualCompare,Kd as AlwaysCompare,Ld as StaticDrawUsage,Md as DynamicDrawUsage,Nd as StreamDrawUsage,Od as StaticReadUsage,Pd as DynamicReadUsage,Qd as StreamReadUsage,Rd as StaticCopyUsage,Sd as DynamicCopyUsage,Td as StreamCopyUsage,Ud as GLSL1,Vd as GLSL3,Wd as WebGLCoordinateSystem,Xd as WebGPUCoordinateSystem,Yd as TimestampQuery,Zd as InterpolationSamplingType,$d as InterpolationSamplingMode,_d as Compatibility,ae as RenderObjectRefreshType,og as EventDispatcher,pg as Layers,sg as Clock,qg as Timer,tg as Uniform,ug as UniformsGroup,xg as DataUtils,Kg as BufferAttribute,Lg as Int8BufferAttribute,Mg as Uint8BufferAttribute,Ng as Uint8ClampedBufferAttribute,Og as Int16BufferAttribute,Pg as Uint16BufferAttribute,Qg as Int32BufferAttribute,Rg as Uint32BufferAttribute,Sg as Float16BufferAttribute,Tg as Float32BufferAttribute,fh as InstancedBufferAttribute,gh as GLBufferAttribute,ih as InterleavedBuffer,mh as InterleavedBufferAttribute,lh as InstancedInterleavedBuffer,rh as Cache,uh as DefaultLoadingManager,Wq as Audio,$q as PositionalAudio,dr as AudioListener,jr as AudioAnalyser,uk as MaterialLoader,Fq as ObjectLoader,Fj as BufferGeometryLoader,Ui as TextureLoader,$i as CubeTextureLoader,ej as DataTextureLoader,kj as CompressedTextureLoader,Ai as AnimationLoader,Th as AudioLoader,Uh as ImageBitmapLoader,Ih as FileLoader,Nh as ImageLoader,th as LoadingManager,vh as Loader,xh as LoaderUtils,Ph as AudioContext,kr as ShaderChunk,lr as UniformsLib,nr as ShaderLib,Wj as UniformsUtils,Ck as Object3D,mj as BufferGeometry,Ej as InstancedBufferGeometry,or as Raycaster,Zp as Fog,$p as FogExp2,_p as Scene,sr as RenderTarget,ur as RenderTarget3D,dq as Camera,kq as PerspectiveCamera,yq as OrthographicCamera,vr as ArrayCamera,wr as CubeCamera,yr as StereoCamera,aq as Light,oq as LightShadow,Bq as AmbientLight,Aq as DirectionalLight,cq as HemisphereLight,Eq as LightProbe,wq as PointLight,Cq as RectAreaLight,tq as SpotLight,al as Group,Um as Bone,Km as LOD,Vm as Skeleton,bl as Mesh,Nm as SkinnedMesh,ql as InstancedMesh,vm as Line,Hm as LineSegments,Gm as LineLoop,om as Points,am as Sprite,Cl as BatchedMesh,Wh as AnimationUtils,di as KeyframeTrack,ji as BooleanKeyframeTrack,li as ColorKeyframeTrack,mi as NumberKeyframeTrack,ni as QuaternionKeyframeTrack,qi as StringKeyframeTrack,si as VectorKeyframeTrack,ti as AnimationClip,Dr as PropertyBinding,Or as PropertyMixer,Ur as AnimationAction,Vr as AnimationMixer,$r as AnimationObjectGroup,Ki as TextureSource,Li as Source,Qi as Texture,_i as DataTexture,aj as Data3DTexture,bj as DataArrayTexture,fj as CompressedTexture,gj as CompressedArrayTexture,hj as CompressedCubeTexture,bs as DepthTexture,cs as CubeDepthTexture,Vi as CubeTexture,Wi as CanvasTexture,Xi as FramebufferTexture,Yi as ExternalTexture,fs as VideoTexture,gs as VideoFrameTexture,hs as HTMLTexture,Jj as Material,Yj as ShaderMaterial,Zj as RawShaderMaterial,_j as LineBasicMaterial,ak as LineDashedMaterial,bk as PointsMaterial,ck as SpriteMaterial,dk as ShadowMaterial,ek as MeshBasicMaterial,fk as MeshDepthMaterial,gk as MeshDistanceMaterial,hk as MeshLambertMaterial,ik as MeshMatcapMaterial,jk as MeshNormalMaterial,kk as MeshPhongMaterial,lk as MeshToonMaterial,mk as MeshStandardMaterial,nk as MeshPhysicalMaterial,no as ShapeUtils,Xm as Curve,dn as ArcCurve,mn as CatmullRomCurve3,jn as CubicBezierCurve,kn as CubicBezierCurve3,cn as EllipseCurve,en as LineCurve,fn as LineCurve3,gn as QuadraticBezierCurve,hn as QuadraticBezierCurve3,ln as SplineCurve,so as CurvePath,to as Path,uo as Shape,vo as ShapePath,Go as PlaneGeometry,Ho as BoxGeometry,Io as SphereGeometry,Wo as CircleGeometry,Xo as RingGeometry,Yo as CylinderGeometry,Zo as ConeGeometry,$o as TorusGeometry,_o as TorusKnotGeometry,dp as LatheGeometry,ep as CapsuleGeometry,fp as PolyhedronGeometry,gp as TetrahedronGeometry,hp as OctahedronGeometry,ip as IcosahedronGeometry,jp as DodecahedronGeometry,op as EdgesGeometry,pp as WireframeGeometry,qp as TubeGeometry,xp as ShapeGeometry,yp as ExtrudeGeometry,ks as Controls,Fi as ImageUtils,ls as TextureUtils,us as AxesHelper,vs as GridHelper,ws as PolarGridHelper,xs as BoxHelper,ys as Box3Helper,zs as PlaneHelper,As as SkeletonHelper,Bs as ArrowHelper,Vs as PointLightHelper,Ws as HemisphereLightHelper,Xs as DirectionalLightHelper,Ys as SpotLightHelper,Zs as CameraHelper,WebGLUtils,rt as WebGLRenderTarget,st as WebGLArrayRenderTarget,tt as WebGL3DRenderTarget,ut as WebGLCubeRenderTarget,wt as PMREMGenerator,Mt as WebXRController};