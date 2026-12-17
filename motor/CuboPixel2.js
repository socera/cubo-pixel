/* js-aruco2 (MIT) · svd.js, cv.js, aruco.js, posit1.js · github.com/damianofalcioni/js-aruco2 */
(function(){var NS={};
(function(){var require=function(){return NS};
/*
Copyright (c) 2012 Juan Mellado

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.
*/

/*
References:
- "Numerical Recipes in C - Second Edition"
  http://www.nr.com/
*/

var SVD = SVD || {};
this.SVD = SVD;

SVD.svdcmp = function(a, m, n, w, v){
  var flag, i, its, j, jj, k, l, nm,
      anorm = 0.0, c, f, g = 0.0, h, s, scale = 0.0, x, y, z, rv1 = [];
      
  //Householder reduction to bidiagonal form
  for (i = 0; i < n; ++ i){
    l = i + 1;
    rv1[i] = scale * g;
    g = s = scale = 0.0;
    if (i < m){
      for (k = i; k < m; ++ k){
        scale += Math.abs( a[k][i] );
      }
      if (0.0 !== scale){
        for (k = i; k < m; ++ k){
          a[k][i] /= scale;
          s += a[k][i] * a[k][i];
        }
        f = a[i][i];
        g = -SVD.sign( Math.sqrt(s), f );
        h = f * g - s;
        a[i][i] = f - g;
        for (j = l; j < n; ++ j){
          for (s = 0.0, k = i; k < m; ++ k){
            s += a[k][i] * a[k][j];
          }
          f = s / h;
          for (k = i; k < m; ++ k){
            a[k][j] += f * a[k][i];
          }
        }
        for (k = i; k < m; ++ k){
          a[k][i] *= scale;
        }
      }
    }
    w[i] = scale * g;
    g = s = scale = 0.0;
    if ( (i < m) && (i !== n - 1) ){
      for (k = l; k < n; ++ k){
        scale += Math.abs( a[i][k] );
      }
      if (0.0 !== scale){
        for (k = l; k < n; ++ k){
          a[i][k] /= scale;
          s += a[i][k] * a[i][k];
        }
        f = a[i][l];
        g = -SVD.sign( Math.sqrt(s), f );
        h = f * g - s;
        a[i][l] = f - g;
        for (k = l; k < n; ++ k){
          rv1[k] = a[i][k] / h;
        }
        for (j = l; j < m; ++ j){
          for (s = 0.0, k = l; k < n; ++ k){
            s += a[j][k] * a[i][k];
          }
          for (k = l; k < n; ++ k){
            a[j][k] += s * rv1[k];
          }
        }
        for (k = l; k < n; ++ k){
          a[i][k] *= scale;
        }
      }
    }
    anorm = Math.max(anorm, ( Math.abs( w[i] ) + Math.abs( rv1[i] ) ) );
  }

  //Acumulation of right-hand transformation
  for (i = n - 1; i >= 0; -- i){
    if (i < n - 1){
      if (0.0 !== g){
        for (j = l; j < n; ++ j){
          v[j][i] = ( a[i][j] / a[i][l] ) / g;
        }
        for (j = l; j < n; ++ j){
          for (s = 0.0, k = l; k < n; ++ k){
            s += a[i][k] * v[k][j];
          }
          for (k = l; k < n; ++ k){
            v[k][j] += s * v[k][i];
          }
        }
      }
      for (j = l; j < n; ++ j){
        v[i][j] = v[j][i] = 0.0;
      }
    }
    v[i][i] = 1.0;
    g = rv1[i];
    l = i;
  }

  //Acumulation of left-hand transformation
  for (i = Math.min(n, m) - 1; i >= 0; -- i){
    l = i + 1;
    g = w[i];
    for (j = l; j < n; ++ j){
      a[i][j] = 0.0;
    }
    if (0.0 !== g){
      g = 1.0 / g;
      for (j = l; j < n; ++ j){
        for (s = 0.0, k = l; k < m; ++ k){
          s += a[k][i] * a[k][j];
        }
        f = (s / a[i][i]) * g;
        for (k = i; k < m; ++ k){
          a[k][j] += f * a[k][i];
        }
      }
      for (j = i; j < m; ++ j){
        a[j][i] *= g;
      }
    }else{
        for (j = i; j < m; ++ j){
          a[j][i] = 0.0;
        }
    }
    ++ a[i][i];
  }

  //Diagonalization of the bidiagonal form
  for (k = n - 1; k >= 0; -- k){
    for (its = 1; its <= 30; ++ its){
      flag = true;
      for (l = k; l >= 0; -- l){
        nm = l - 1;
        if ( Math.abs( rv1[l] ) + anorm === anorm ){
          flag = false;
          break;
        }
        if ( Math.abs( w[nm] ) + anorm === anorm ){
          break;
        }
      }
      if (flag){
        c = 0.0;
        s = 1.0;
        for (i = l; i <= k; ++ i){
          f = s * rv1[i];
          if ( Math.abs(f) + anorm === anorm ){
            break;
          }
          g = w[i];
          h = SVD.pythag(f, g);
          w[i] = h;
          h = 1.0 / h;
          c = g * h;
          s = -f * h;
          for (j = 1; j <= m; ++ j){
            y = a[j][nm];
            z = a[j][i];
            a[j][nm] = y * c + z * s;
            a[j][i] = z * c - y * s;
          }
        }
      }

      //Convergence
      z = w[k];
      if (l === k){
        if (z < 0.0){
          w[k] = -z;
          for (j = 0; j < n; ++ j){
            v[j][k] = -v[j][k];
          }
        }
        break;
      }

      if (30 === its){
        return false;
      }

      //Shift from bottom 2-by-2 minor
      x = w[l];
      nm = k - 1;
      y = w[nm];
      g = rv1[nm];
      h = rv1[k];
      f = ( (y - z) * (y + z) + (g - h) * (g + h) ) / (2.0 * h * y);
      g = SVD.pythag( f, 1.0 );
      f = ( (x - z) * (x + z) + h * ( (y / (f + SVD.sign(g, f) ) ) - h) ) / x;

      //Next QR transformation
      c = s = 1.0;
      for (j = l; j <= nm; ++ j){
        i = j + 1;
        g = rv1[i];
        y = w[i];
        h = s * g;
        g = c * g;
        z = SVD.pythag(f, h);
        rv1[j] = z;
        c = f / z;
        s = h / z;
        f = x * c + g * s;
        g = g * c - x * s;
        h = y * s;
        y *= c;
        for (jj = 0; jj < n; ++ jj){
          x = v[jj][j];
          z = v[jj][i];
          v[jj][j] = x * c + z * s;
          v[jj][i] = z * c - x * s;
        }
        z = SVD.pythag(f, h);
        w[j] = z;
        if (0.0 !== z){
          z = 1.0 / z;
          c = f * z;
          s = h * z;
        }
        f = c * g + s * y;
        x = c * y - s * g;
        for (jj = 0; jj < m; ++ jj){
          y = a[jj][j];
          z = a[jj][i];
          a[jj][j] = y * c + z * s;
          a[jj][i] = z * c - y * s;
        }
      }
      rv1[l] = 0.0;
      rv1[k] = f;
      w[k] = x;
    }
  }

  return true;
};

SVD.pythag = function(a, b){
  var at = Math.abs(a), bt = Math.abs(b), ct;

  if (at > bt){
    ct = bt / at;
    return at * Math.sqrt(1.0 + ct * ct);
  }
    
  if (0.0 === bt){
    return 0.0;
  }

  ct = at / bt;
  return bt * Math.sqrt(1.0 + ct * ct);
};

SVD.sign = function(a, b){
  return b >= 0.0? Math.abs(a): -Math.abs(a);
};

}).call(NS);
(function(){var require=function(){return NS};
/*
Copyright (c) 2011 Juan Mellado

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.
*/

/*
References:
- "OpenCV: Open Computer Vision Library"
  http://sourceforge.net/projects/opencvlibrary/
- "Stack Blur: Fast But Goodlooking"
  http://incubator.quasimondo.com/processing/fast_blur_deluxe.php
*/

var CV = CV || {};
this.CV = CV;

CV.Image = function(width, height, data){
  this.width = width || 0;
  this.height = height || 0;
  this.data = data || [];
};

CV.grayscale = function(imageSrc, imageDst){
  var src = imageSrc.data, dst = imageDst.data, len = src.length,
      i = 0, j = 0;

  for (; i < len; i += 4){
    dst[j ++] =
      (src[i] * 0.299 + src[i + 1] * 0.587 + src[i + 2] * 0.114 + 0.5) & 0xff;
  }

  imageDst.width = imageSrc.width;
  imageDst.height = imageSrc.height;

  return imageDst;
};

CV.threshold = function(imageSrc, imageDst, threshold){
  var src = imageSrc.data, dst = imageDst.data,
      len = src.length, tab = [], i;

  for (i = 0; i < 256; ++ i){
    tab[i] = i <= threshold? 0: 255;
  }

  for (i = 0; i < len; ++ i){
    dst[i] = tab[ src[i] ];
  }

  imageDst.width = imageSrc.width;
  imageDst.height = imageSrc.height;

  return imageDst;
};

CV.adaptiveThreshold = function(imageSrc, imageDst, kernelSize, threshold){
  var src = imageSrc.data, dst = imageDst.data, len = src.length, tab = [], i;

  CV.stackBoxBlur(imageSrc, imageDst, kernelSize);

  for (i = 0; i < 768; ++ i){
    tab[i] = (i - 255 <= -threshold)? 255: 0;
  }

  for (i = 0; i < len; ++ i){
    dst[i] = tab[ src[i] - dst[i] + 255 ];
  }

  imageDst.width = imageSrc.width;
  imageDst.height = imageSrc.height;

  return imageDst;
};

CV.otsu = function(imageSrc){
  var src = imageSrc.data, len = src.length, hist = [],
      threshold = 0, sum = 0, sumB = 0, wB = 0, wF = 0, max = 0,
      mu, between, i;

  for (i = 0; i < 256; ++ i){
    hist[i] = 0;
  }

  for (i = 0; i < len; ++ i){
    hist[ src[i] ] ++;
  }

  for (i = 0; i < 256; ++ i){
    sum += hist[i] * i;
  }

  for (i = 0; i < 256; ++ i){
    wB += hist[i];
    if (0 !== wB){

      wF = len - wB;
      if (0 === wF){
        break;
      }

      sumB += hist[i] * i;

      mu = (sumB / wB) - ( (sum - sumB) / wF );

      between = wB * wF * mu * mu;

      if (between > max){
        max = between;
        threshold = i;
      }
    }
  }

  return threshold;
};

CV.stackBoxBlurMult =
  [1, 171, 205, 293, 57, 373, 79, 137, 241, 27, 391, 357, 41, 19, 283, 265];

CV.stackBoxBlurShift =
  [0, 9, 10, 11, 9, 12, 10, 11, 12, 9, 13, 13, 10, 9, 13, 13];

CV.BlurStack = function(){
  this.color = 0;
  this.next = null;
};

CV.stackBoxBlur = function(imageSrc, imageDst, kernelSize){
  var src = imageSrc.data, dst = imageDst.data,
      height = imageSrc.height, width = imageSrc.width,
      heightMinus1 = height - 1, widthMinus1 = width - 1,
      size = kernelSize + kernelSize + 1, radius = kernelSize + 1,
      mult = CV.stackBoxBlurMult[kernelSize],
      shift = CV.stackBoxBlurShift[kernelSize],
      stack, stackStart, color, sum, pos, start, p, x, y, i;

  stack = stackStart = new CV.BlurStack();
  for (i = 1; i < size; ++ i){
    stack = stack.next = new CV.BlurStack();
  }
  stack.next = stackStart;

  pos = 0;

  for (y = 0; y < height; ++ y){
    start = pos;

    color = src[pos];
    sum = radius * color;

    stack = stackStart;
    for (i = 0; i < radius; ++ i){
      stack.color = color;
      stack = stack.next;
    }
    for (i = 1; i < radius; ++ i){
      stack.color = src[pos + i];
      sum += stack.color;
      stack = stack.next;
    }

    stack = stackStart;
    for (x = 0; x < width; ++ x){
      dst[pos ++] = (sum * mult) >>> shift;

      p = x + radius;
      p = start + (p < widthMinus1? p: widthMinus1);
      sum -= stack.color - src[p];

      stack.color = src[p];
      stack = stack.next;
    }
  }

  for (x = 0; x < width; ++ x){
    pos = x;
    start = pos + width;

    color = dst[pos];
    sum = radius * color;

    stack = stackStart;
    for (i = 0; i < radius; ++ i){
      stack.color = color;
      stack = stack.next;
    }
    for (i = 1; i < radius; ++ i){
      stack.color = dst[start];
      sum += stack.color;
      stack = stack.next;

      start += width;
    }

    stack = stackStart;
    for (y = 0; y < height; ++ y){
      dst[pos] = (sum * mult) >>> shift;

      p = y + radius;
      p = x + ( (p < heightMinus1? p: heightMinus1) * width );
      sum -= stack.color - dst[p];

      stack.color = dst[p];
      stack = stack.next;

      pos += width;
    }
  }

  return imageDst;
};

CV.gaussianBlur = function(imageSrc, imageDst, imageMean, kernelSize){
  var kernel = CV.gaussianKernel(kernelSize);

  imageDst.width = imageSrc.width;
  imageDst.height = imageSrc.height;

  imageMean.width = imageSrc.width;
  imageMean.height = imageSrc.height;

  CV.gaussianBlurFilter(imageSrc, imageMean, kernel, true);
  CV.gaussianBlurFilter(imageMean, imageDst, kernel, false);

  return imageDst;
};

CV.gaussianBlurFilter = function(imageSrc, imageDst, kernel, horizontal){
  var src = imageSrc.data, dst = imageDst.data,
      height = imageSrc.height, width = imageSrc.width,
      pos = 0, limit = kernel.length >> 1,
      cur, value, i, j, k;

  for (i = 0; i < height; ++ i){

    for (j = 0; j < width; ++ j){
      value = 0.0;

      for (k = -limit; k <= limit; ++ k){

        if (horizontal){
          cur = pos + k;
          if (j + k < 0){
            cur = pos;
          }
          else if (j + k >= width){
            cur = pos;
          }
        }else{
          cur = pos + (k * width);
          if (i + k < 0){
            cur = pos;
          }
          else if (i + k >= height){
            cur = pos;
          }
        }

        value += kernel[limit + k] * src[cur];
      }

      dst[pos ++] = horizontal? value: (value + 0.5) & 0xff;
    }
  }

  return imageDst;
};

CV.gaussianKernel = function(kernelSize){
  var tab =
    [ [1],
      [0.25, 0.5, 0.25],
      [0.0625, 0.25, 0.375, 0.25, 0.0625],
      [0.03125, 0.109375, 0.21875, 0.28125, 0.21875, 0.109375, 0.03125] ],
    kernel = [], center, sigma, scale2X, sum, x, i;

  if ( (kernelSize <= 7) && (kernelSize % 2 === 1) ){
    kernel = tab[kernelSize >> 1];
  }else{
    center = (kernelSize - 1.0) * 0.5;
    sigma = 0.8 + (0.3 * (center - 1.0) );
    scale2X = -0.5 / (sigma * sigma);
    sum = 0.0;
    for (i = 0; i < kernelSize; ++ i){
      x = i - center;
      sum += kernel[i] = Math.exp(scale2X * x * x);
    }
    sum = 1 / sum;
    for (i = 0; i < kernelSize; ++ i){
      kernel[i] *= sum;
    }
  }

  return kernel;
};

CV.findContours = function(imageSrc, binary){
  var width = imageSrc.width, height = imageSrc.height, contours = [],
      src, deltas, pos, pix, nbd, outer, hole, i, j;

  src = CV.binaryBorder(imageSrc, binary);

  deltas = CV.neighborhoodDeltas(width + 2);

  pos = width + 3;
  nbd = 1;

  for (i = 0; i < height; ++ i, pos += 2){

    for (j = 0; j < width; ++ j, ++ pos){
      pix = src[pos];

      if (0 !== pix){
        outer = hole = false;

        if (1 === pix && 0 === src[pos - 1]){
          outer = true;
        }
        else if (pix >= 1 && 0 === src[pos + 1]){
          hole = true;
        }

        if (outer || hole){
          ++ nbd;

          contours.push( CV.borderFollowing(src, pos, nbd, {x: j, y: i}, hole, deltas) );
        }
      }
    }
  }

  return contours;
};

CV.borderFollowing = function(src, pos, nbd, point, hole, deltas){
  var contour = [], pos1, pos3, pos4, s, s_end, s_prev;

  contour.hole = hole;

  s = s_end = hole? 0: 4;
  do{
    s = (s - 1) & 7;
    pos1 = pos + deltas[s];
    if (src[pos1] !== 0){
      break;
    }
  }while(s !== s_end);

  if (s === s_end){
    src[pos] = -nbd;
    contour.push( {x: point.x, y: point.y} );

  }else{
    pos3 = pos;
    s_prev = s ^ 4;

    while(true){
      s_end = s;

      do{
        pos4 = pos3 + deltas[++ s];
      }while(src[pos4] === 0);

      s &= 7;

      if ( ( (s - 1) >>> 0) < (s_end >>> 0) ){
        src[pos3] = -nbd;
      }
      else if (src[pos3] === 1){
        src[pos3] = nbd;
      }

      contour.push( {x: point.x, y: point.y} );

      s_prev = s;

      point.x += CV.neighborhood[s][0];
      point.y += CV.neighborhood[s][1];

      if ( (pos4 === pos) && (pos3 === pos1) ){
        break;
      }

      pos3 = pos4;
      s = (s + 4) & 7;
    }
  }

  return contour;
};

CV.neighborhood =
  [ [1, 0], [1, -1], [0, -1], [-1, -1], [-1, 0], [-1, 1], [0, 1], [1, 1] ];

CV.neighborhoodDeltas = function(width){
  var deltas = [], len = CV.neighborhood.length, i = 0;

  for (; i < len; ++ i){
    deltas[i] = CV.neighborhood[i][0] + (CV.neighborhood[i][1] * width);
  }

  return deltas.concat(deltas);
};

CV.approxPolyDP = function(contour, epsilon){
  var slice = {start_index: 0, end_index: 0},
      right_slice = {start_index: 0, end_index: 0},
      poly = [], stack = [], len = contour.length,
      pt, start_pt, end_pt, dist, max_dist, le_eps,
      dx, dy, i, j, k;

  epsilon *= epsilon;

  k = 0;

  for (i = 0; i < 3; ++ i){
    max_dist = 0;

    k = (k + right_slice.start_index) % len;
    start_pt = contour[k];
    if (++ k === len) {k = 0;}

    for (j = 1; j < len; ++ j){
      pt = contour[k];
      if (++ k === len) {k = 0;}

      dx = pt.x - start_pt.x;
      dy = pt.y - start_pt.y;
      dist = dx * dx + dy * dy;

      if (dist > max_dist){
        max_dist = dist;
        right_slice.start_index = j;
      }
    }
  }

  if (max_dist <= epsilon){
    poly.push( {x: start_pt.x, y: start_pt.y} );

  }else{
    slice.start_index = k;
    slice.end_index = (right_slice.start_index += slice.start_index);

    right_slice.start_index -= right_slice.start_index >= len? len: 0;
    right_slice.end_index = slice.start_index;
    if (right_slice.end_index < right_slice.start_index){
      right_slice.end_index += len;
    }

    stack.push( {start_index: right_slice.start_index, end_index: right_slice.end_index} );
    stack.push( {start_index: slice.start_index, end_index: slice.end_index} );
  }

  while(stack.length !== 0){
    slice = stack.pop();

    end_pt = contour[slice.end_index % len];
    start_pt = contour[k = slice.start_index % len];
    if (++ k === len) {k = 0;}

    if (slice.end_index <= slice.start_index + 1){
      le_eps = true;

    }else{
      max_dist = 0;

      dx = end_pt.x - start_pt.x;
      dy = end_pt.y - start_pt.y;

      for (i = slice.start_index + 1; i < slice.end_index; ++ i){
        pt = contour[k];
        if (++ k === len) {k = 0;}

        dist = Math.abs( (pt.y - start_pt.y) * dx - (pt.x - start_pt.x) * dy);

        if (dist > max_dist){
          max_dist = dist;
          right_slice.start_index = i;
        }
      }

      le_eps = max_dist * max_dist <= epsilon * (dx * dx + dy * dy);
    }

    if (le_eps){
      poly.push( {x: start_pt.x, y: start_pt.y} );

    }else{
      right_slice.end_index = slice.end_index;
      slice.end_index = right_slice.start_index;

      stack.push( {start_index: right_slice.start_index, end_index: right_slice.end_index} );
      stack.push( {start_index: slice.start_index, end_index: slice.end_index} );
    }
  }

  return poly;
};

CV.warp = function(imageSrc, imageDst, contour, warpSize){
  var src = imageSrc.data, dst = imageDst.data,
      width = imageSrc.width, height = imageSrc.height,
      pos = 0,
      sx1, sx2, dx1, dx2, sy1, sy2, dy1, dy2, p1, p2, p3, p4,
      m, r, s, t, u, v, w, x, y, i, j;

  m = CV.getPerspectiveTransform(contour, warpSize - 1);

  r = m[8];
  s = m[2];
  t = m[5];

  for (i = 0; i < warpSize; ++ i){
    r += m[7];
    s += m[1];
    t += m[4];

    u = r;
    v = s;
    w = t;

    for (j = 0; j < warpSize; ++ j){
      u += m[6];
      v += m[0];
      w += m[3];

      x = v / u;
      y = w / u;

      sx1 = x >>> 0;
      sx2 = (sx1 === width - 1)? sx1: sx1 + 1;
      dx1 = x - sx1;
      dx2 = 1.0 - dx1;

      sy1 = y >>> 0;
      sy2 = (sy1 === height - 1)? sy1: sy1 + 1;
      dy1 = y - sy1;
      dy2 = 1.0 - dy1;

      p1 = p2 = sy1 * width;
      p3 = p4 = sy2 * width;

      dst[pos ++] =
        (dy2 * (dx2 * src[p1 + sx1] + dx1 * src[p2 + sx2]) +
         dy1 * (dx2 * src[p3 + sx1] + dx1 * src[p4 + sx2]) ) & 0xff;

    }
  }

  imageDst.width = warpSize;
  imageDst.height = warpSize;

  return imageDst;
};

CV.getPerspectiveTransform = function(src, size){
  var rq = CV.square2quad(src);

  rq[0] /= size;
  rq[1] /= size;
  rq[3] /= size;
  rq[4] /= size;
  rq[6] /= size;
  rq[7] /= size;

  return rq;
};

CV.square2quad = function(src){
  var sq = [], px, py, dx1, dx2, dy1, dy2, den;

  px = src[0].x - src[1].x + src[2].x - src[3].x;
  py = src[0].y - src[1].y + src[2].y - src[3].y;

  if (0 === px && 0 === py){
    sq[0] = src[1].x - src[0].x;
    sq[1] = src[2].x - src[1].x;
    sq[2] = src[0].x;
    sq[3] = src[1].y - src[0].y;
    sq[4] = src[2].y - src[1].y;
    sq[5] = src[0].y;
    sq[6] = 0;
    sq[7] = 0;
    sq[8] = 1;

  }else{
    dx1 = src[1].x - src[2].x;
    dx2 = src[3].x - src[2].x;
    dy1 = src[1].y - src[2].y;
    dy2 = src[3].y - src[2].y;
    den = dx1 * dy2 - dx2 * dy1;

    sq[6] = (px * dy2 - dx2 * py) / den;
    sq[7] = (dx1 * py - px * dy1) / den;
    sq[8] = 1;
    sq[0] = src[1].x - src[0].x + sq[6] * src[1].x;
    sq[1] = src[3].x - src[0].x + sq[7] * src[3].x;
    sq[2] = src[0].x;
    sq[3] = src[1].y - src[0].y + sq[6] * src[1].y;
    sq[4] = src[3].y - src[0].y + sq[7] * src[3].y;
    sq[5] = src[0].y;
  }

  return sq;
};

CV.isContourConvex = function(contour){
  var orientation = 0, convex = true,
      len = contour.length, i = 0, j = 0,
      cur_pt, prev_pt, dxdy0, dydx0, dx0, dy0, dx, dy;

  prev_pt = contour[len - 1];
  cur_pt = contour[0];

  dx0 = cur_pt.x - prev_pt.x;
  dy0 = cur_pt.y - prev_pt.y;

  for (; i < len; ++ i){
    if (++ j === len) {j = 0;}

    prev_pt = cur_pt;
    cur_pt = contour[j];

    dx = cur_pt.x - prev_pt.x;
    dy = cur_pt.y - prev_pt.y;
    dxdy0 = dx * dy0;
    dydx0 = dy * dx0;

    orientation |= dydx0 > dxdy0? 1: (dydx0 < dxdy0? 2: 3);

    if (3 === orientation){
        convex = false;
        break;
    }

    dx0 = dx;
    dy0 = dy;
  }

  return convex;
};

CV.perimeter = function(poly){
  var len = poly.length, i = 0, j = len - 1,
      p = 0.0, dx, dy;

  for (; i < len; j = i ++){
    dx = poly[i].x - poly[j].x;
    dy = poly[i].y - poly[j].y;

    p += Math.sqrt(dx * dx + dy * dy) ;
  }

  return p;
};

CV.minEdgeLength = function(poly){
  var len = poly.length, i = 0, j = len - 1,
      min = Infinity, d, dx, dy;

  for (; i < len; j = i ++){
    dx = poly[i].x - poly[j].x;
    dy = poly[i].y - poly[j].y;

    d = dx * dx + dy * dy;

    if (d < min){
      min = d;
    }
  }

  return Math.sqrt(min);
};

CV.countNonZero = function(imageSrc, square){
  var src = imageSrc.data, height = square.height, width = square.width,
      pos = square.x + (square.y * imageSrc.width),
      span = imageSrc.width - width,
      nz = 0, i, j;

  for (i = 0; i < height; ++ i){

    for (j = 0; j < width; ++ j){

      if ( 0 !== src[pos ++] ){
        ++ nz;
      }
    }

    pos += span;
  }

  return nz;
};

CV.binaryBorder = function(imageSrc, dst){
  var src = imageSrc.data, height = imageSrc.height, width = imageSrc.width,
      posSrc = 0, posDst = 0, i, j;

  for (j = -2; j < width; ++ j){
    dst[posDst ++] = 0;
  }

  for (i = 0; i < height; ++ i){
    dst[posDst ++] = 0;

    for (j = 0; j < width; ++ j){
      dst[posDst ++] = (0 === src[posSrc ++]? 0: 1);
    }

    dst[posDst ++] = 0;
  }

  for (j = -2; j < width; ++ j){
    dst[posDst ++] = 0;
  }

  return dst;
};

}).call(NS);
(function(){var require=function(){return NS};
/*
Copyright (c) 2020 Damiano Falcioni
Copyright (c) 2011 Juan Mellado

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.
*/

/*
References:
- "ArUco: a minimal library for Augmented Reality applications based on OpenCv"
  http://www.uco.es/investiga/grupos/ava/node/26
- "js-aruco: a port to JavaScript of the ArUco library"
  https://github.com/jcmellado/js-aruco
*/

var AR = {};
var CV = this.CV || require('./cv').CV;
this.AR = AR;

AR.DICTIONARIES = {};

AR.Dictionary = function (dicName) {
  this.codes = {};
  this.codeList = [];
  this.tau = 0;
  this._initialize(dicName);
};

AR.Dictionary.prototype._initialize = function (dicName) {
  this.codes = {};
  this.codeList = [];
  this.tau = 0;
  this.nBits = 0;
  this.markSize = 0;
  this.dicName = dicName;
  var dictionary = AR.DICTIONARIES[dicName];
  if (!dictionary)
    throw 'The dictionary "' + dicName + '" is not recognized.';
  
  this.nBits = dictionary.nBits;
  this.markSize = Math.sqrt(dictionary.nBits) + 2;
  for (var i = 0; i < dictionary.codeList.length; i++) {
    var code = null;
    if (typeof dictionary.codeList[i] === 'number')
      code = this._hex2bin(dictionary.codeList[i], dictionary.nBits);
    if (typeof dictionary.codeList[i] === 'string')
      code = this._hex2bin(parseInt(dictionary.codeList[i], 16), dictionary.nBits);
    if (Array.isArray(dictionary.codeList[i])) 
      code = this._bytes2bin(dictionary.codeList[i], dictionary.nBits);
    if (code === null) 
      throw 'Invalid code ' + i + ' in dictionary ' + dicName + ': ' + JSON.stringify(dictionary.codeList[i]);
    if (code.length != dictionary.nBits)
      throw 'The code ' + i + ' in dictionary ' + dicName + ' is not ' +  dictionary.nBits + ' bits long but ' + code.length + ': ' + code;
    this.codeList.push(code);
    this.codes[code] = {
      id: i
    };
  }
  this.tau = dictionary.tau || this._calculateTau();
};

AR.Dictionary.prototype.find = function (bits) {
  var val = '',
    i, j;
  for (i = 0; i < bits.length; i++) {
    var bitRow = bits[i];
    for (j = 0; j < bitRow.length; j++) {
      val += bitRow[j];
    }
  }
  var minFound = this.codes[val];
  if (minFound)
    return {
      id: minFound.id,
      distance: 0
    };

  for (i = 0; i < this.codeList.length; i++) {
    var code = this.codeList[i];
    var distance = this._hammingDistance(val, code);
    if (this._hammingDistance(val, code) < this.tau) {
      if (!minFound || minFound.distance > distance) {
        minFound = {
          id: this.codes[code].id,
          distance: distance
        };
      }
    }
  }
  return minFound;
};

AR.Dictionary.prototype._hex2bin = function (hex, nBits) {
  return hex.toString(2).padStart(nBits, '0');
};

AR.Dictionary.prototype._bytes2bin = function (byteList, nBits) {
  var bits = '', byte;
  for (byte of byteList) {
    bits += byte.toString(2).padStart(bits.length + 8 > nBits?nBits - bits.length:8, '0');
  }
  return bits;
};

AR.Dictionary.prototype._hammingDistance = function (str1, str2) {
  if (str1.length != str2.length)
    throw 'Hamming distance calculation require inputs of the same length';
  var distance = 0,
    i;
  for (i = 0; i < str1.length; i++)
    if (str1[i] !== str2[i])
      distance += 1;
  return distance;
};

AR.Dictionary.prototype._calculateTau = function () {
  var tau = Number.MAX_VALUE;
  for(var i=0;i<this.codeList.length;i++)
    for(var j=i+1;j<this.codeList.length;j++) {
      var distance = this._hammingDistance(this.codeList[i], this.codeList[j]);
      tau = distance < tau ? distance : tau;
    }
  return tau;
};

AR.Dictionary.prototype.generateSVG = function (id) {
  var code = this.codeList[id];
  if (code == null)
    throw 'The id "' + id + '" is not valid for the dictionary "' + this.dicName + '". ID must be between 0 and ' + (this.codeList.length-1) + ' included.';
  var size = this.markSize - 2;
  var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+ (size+4) + ' ' + (size+4) + '">';
  svg += '<rect x="0" y="0" width="' + (size+4) + '" height="' + (size+4) + '" fill="white"/>';
  svg += '<rect x="1" y="1" width="' + (size+2) + '" height="' + (size+2) + '" fill="black"/>';
  for(var y=0;y<size;y++) {
    for(var x=0;x<size;x++) {
      if (code[y*size+x]=='1') 
        svg += '<rect x="' + (x+2) + '" y="' + (y+2) + '" width="1" height="1" fill="white"/>';
    }
  }
  svg += '</svg>';
  return svg;
};

AR.Marker = function (id, corners, hammingDistance) {
  this.id = id;
  this.corners = corners;
  this.hammingDistance = hammingDistance;
};

AR.Detector = function (config) {
  config = config || {};
  this.grey = new CV.Image();
  this.thres = new CV.Image();
  this.homography = new CV.Image();
  this.binary = [];
  this.contours = [];
  this.polys = [];
  this.candidates = [];
  config.dictionaryName = config.dictionaryName || 'ARUCO_MIP_36h12';
  this.dictionary = new AR.Dictionary(config.dictionaryName);
  this.dictionary.tau = config.maxHammingDistance != null ? config.maxHammingDistance : this.dictionary.tau;
};

AR.Detector.prototype.detectImage = function (width, height, data) {
  return this.detect({
    width: width,
    height: height,
    data: data
  });
};

AR.Detector.prototype.detectStreamInit = function (width, height, callback) {
  this.streamConfig = {};
  this.streamConfig.width = width;
  this.streamConfig.height = height;
  this.streamConfig.imageSize = width * height * 4; //provided image must be a sequence of rgba bytes (4 bytes represent a pixel)
  this.streamConfig.index = 0;
  this.streamConfig.imageData = new Uint8ClampedArray(this.streamConfig.imageSize);
  this.streamConfig.callback = callback || function (image, markerList) {};
};

//accept data chunks of different sizes
AR.Detector.prototype.detectStream = function (data) {
  for (var i = 0; i < data.length; i++) {
    this.streamConfig.imageData[this.streamConfig.index] = data[i];
    this.streamConfig.index = (this.streamConfig.index + 1) % this.streamConfig.imageSize;
    if (this.streamConfig.index == 0) {
      var image = {
        width: this.streamConfig.width,
        height: this.streamConfig.height,
        data: this.streamConfig.imageData
      };
      var markerList = this.detect(image);
      this.streamConfig.callback(image, markerList);
    }
  }
};

AR.Detector.prototype.detectMJPEGStreamInit = function (width, height, callback, decoderFn) {
  this.mjpeg = {
    decoderFn: decoderFn,
    chunks: [],
    SOI: [0xff, 0xd8],
    EOI: [0xff, 0xd9]
  };
  this.detectStreamInit(width, height, callback);
};

AR.Detector.prototype.detectMJPEGStream = function (chunk) {
  var eoiPos = chunk.findIndex(function (element, index, array) {
    return this.mjpeg.EOI[0] == element && array.length > index + 1 && this.mjpeg.EOI[1] == array[index + 1];
  });
  var soiPos = chunk.findIndex(function (element, index, array) {
    return this.mjpeg.SOI[0] == element && array.length > index + 1 && this.mjpeg.SOI[1] == array[index + 1];
  });

  if (eoiPos === -1) {
    this.mjpeg.chunks.push(chunk);
  } else {
    var part1 = chunk.slice(0, eoiPos + 2);
    if (part1.length) {
      this.mjpeg.chunks.push(part1);
    }
    if (this.mjpeg.chunks.length) {
      var jpegImage = this.mjpeg.chunks.flat();
      var rgba = this.mjpeg.decoderFn(jpegImage);
      this.detectStream(rgba);
    }
    this.mjpeg.chunks = [];
  }
  if (soiPos > -1) {
    this.mjpeg.chunks = [];
    this.mjpeg.chunks.push(chunk.slice(soiPos));
  }
};

AR.Detector.prototype.detect = function (image) {
  CV.grayscale(image, this.grey);
  CV.adaptiveThreshold(this.grey, this.thres, 2, 7);

  this.contours = CV.findContours(this.thres, this.binary);
  //Scale Fix: https://stackoverflow.com/questions/35936397/marker-detection-on-paper-sheet-using-javascript
  //this.candidates = this.findCandidates(this.contours, image.width * 0.20, 0.05, 10);
  this.candidates = this.findCandidates(this.contours, image.width * 0.01, 0.05, 10);
  this.candidates = this.clockwiseCorners(this.candidates);
  this.candidates = this.notTooNear(this.candidates, 10);

  return this.findMarkers(this.grey, this.candidates, 49);
};

AR.Detector.prototype.findCandidates = function (contours, minSize, epsilon, minLength) {
  var candidates = [],
    len = contours.length,
    contour, poly, i;

  this.polys = [];

  for (i = 0; i < len; ++i) {
    contour = contours[i];

    if (contour.length >= minSize) {
      poly = CV.approxPolyDP(contour, contour.length * epsilon);

      this.polys.push(poly);

      if ((4 === poly.length) && (CV.isContourConvex(poly))) {

        if (CV.minEdgeLength(poly) >= minLength) {
          candidates.push(poly);
        }
      }
    }
  }

  return candidates;
};

AR.Detector.prototype.clockwiseCorners = function (candidates) {
  var len = candidates.length,
    dx1, dx2, dy1, dy2, swap, i;

  for (i = 0; i < len; ++i) {
    dx1 = candidates[i][1].x - candidates[i][0].x;
    dy1 = candidates[i][1].y - candidates[i][0].y;
    dx2 = candidates[i][2].x - candidates[i][0].x;
    dy2 = candidates[i][2].y - candidates[i][0].y;

    if ((dx1 * dy2 - dy1 * dx2) < 0) {
      swap = candidates[i][1];
      candidates[i][1] = candidates[i][3];
      candidates[i][3] = swap;
    }
  }

  return candidates;
};

AR.Detector.prototype.notTooNear = function (candidates, minDist) {
  var notTooNear = [],
    len = candidates.length,
    dist, dx, dy, i, j, k;

  for (i = 0; i < len; ++i) {

    for (j = i + 1; j < len; ++j) {
      dist = 0;

      for (k = 0; k < 4; ++k) {
        dx = candidates[i][k].x - candidates[j][k].x;
        dy = candidates[i][k].y - candidates[j][k].y;

        dist += dx * dx + dy * dy;
      }

      if ((dist / 4) < (minDist * minDist)) {

        if (CV.perimeter(candidates[i]) < CV.perimeter(candidates[j])) {
          candidates[i].tooNear = true;
        } else {
          candidates[j].tooNear = true;
        }
      }
    }
  }

  for (i = 0; i < len; ++i) {
    if (!candidates[i].tooNear) {
      notTooNear.push(candidates[i]);
    }
  }

  return notTooNear;
};

AR.Detector.prototype.findMarkers = function (imageSrc, candidates, warpSize) {
  var markers = [],
    len = candidates.length,
    candidate, marker, i;

  for (i = 0; i < len; ++i) {
    candidate = candidates[i];

    CV.warp(imageSrc, this.homography, candidate, warpSize);

    CV.threshold(this.homography, this.homography, CV.otsu(this.homography));

    marker = this.getMarker(this.homography, candidate);
    if (marker) {
      markers.push(marker);
    }
  }

  return markers;
};

AR.Detector.prototype.getMarker = function (imageSrc, candidate) {
  var markSize = this.dictionary.markSize;
  var width = (imageSrc.width / markSize) >>> 0,
    minZero = (width * width) >> 1,
    bits = [],
    rotations = [],
    square, inc, i, j;

  for (i = 0; i < markSize; ++i) {
    inc = (0 === i || (markSize - 1) === i) ? 1 : (markSize - 1);

    for (j = 0; j < markSize; j += inc) {
      square = {
        x: j * width,
        y: i * width,
        width: width,
        height: width
      };
      if (CV.countNonZero(imageSrc, square) > minZero) {
        return null;
      }
    }
  }

  for (i = 0; i < markSize - 2; ++i) {
    bits[i] = [];

    for (j = 0; j < markSize - 2; ++j) {
      square = {
        x: (j + 1) * width,
        y: (i + 1) * width,
        width: width,
        height: width
      };

      bits[i][j] = CV.countNonZero(imageSrc, square) > minZero ? 1 : 0;
    }
  }

  rotations[0] = bits;

  var foundMin = null;
  var rot = 0;
  for (i = 0; i < 4; i++) {
    var found = this.dictionary.find(rotations[i]);
    if (found && (foundMin === null || found.distance < foundMin.distance)) {
      foundMin = found;
      rot = i;
      if (foundMin.distance === 0)
        break;
    }
    rotations[i + 1] = this.rotate(rotations[i]);
  }

  if (foundMin)
    return new AR.Marker(foundMin.id, this.rotate2(candidate, 4 - rot), foundMin.distance);

  return null;
};

AR.Detector.prototype.rotate = function (src) {
  var dst = [],
    len = src.length,
    i, j;

  for (i = 0; i < len; ++i) {
    dst[i] = [];
    for (j = 0; j < src[i].length; ++j) {
      dst[i][j] = src[src[i].length - j - 1][i];
    }
  }

  return dst;
};

AR.Detector.prototype.rotate2 = function (src, rotation) {
  var dst = [],
    len = src.length,
    i;

  for (i = 0; i < len; ++i) {
    dst[i] = src[(rotation + i) % len];
  }

  return dst;
};

}).call(NS);
(function(){var require=function(){return NS};
/*
Copyright (c) 2012 Juan Mellado

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.
*/

/*
References:
- "Iterative Pose Estimation using Coplanar Feature Points"
  Denis Oberkampf, Daniel F. DeMenthon, Larry S. Davis
  http://www.cfar.umd.edu/~daniel/daniel_papersfordownload/CoplanarPts.pdf
*/

var POS = POS || {};
this.POS = POS;

var SVD = this.SVD || require('./svd').SVD;

POS.Posit = function(modelSize, focalLength){
  this.objectPoints = this.buildModel(modelSize);
  this.focalLength = focalLength;

  this.objectVectors = [];
  this.objectNormal = [];
  this.objectMatrix = [[],[],[]];
  
  this.init();
};

POS.Posit.prototype.buildModel = function(modelSize){
  var half = modelSize / 2.0;
  
  return [
    [-half,  half, 0.0],
    [ half,  half, 0.0],
    [ half, -half, 0.0],
    [-half, -half, 0.0] ];
};

POS.Posit.prototype.init = function(){
  var np = this.objectPoints.length,
      vectors = [], n = [], len = 0.0, row = 2, i;
  
  for (i = 0; i < np; ++ i){
    this.objectVectors[i] = [this.objectPoints[i][0] - this.objectPoints[0][0],
                             this.objectPoints[i][1] - this.objectPoints[0][1],
                             this.objectPoints[i][2] - this.objectPoints[0][2]];
                             
    vectors[i] = [this.objectVectors[i][0],
                  this.objectVectors[i][1],
                  this.objectVectors[i][2]];
  }

  while(0.0 === len){
    n[0] = this.objectVectors[1][1] * this.objectVectors[row][2] -
           this.objectVectors[1][2] * this.objectVectors[row][1];
    n[1] = this.objectVectors[1][2] * this.objectVectors[row][0] -
           this.objectVectors[1][0] * this.objectVectors[row][2];
    n[2] = this.objectVectors[1][0] * this.objectVectors[row][1] -
           this.objectVectors[1][1] * this.objectVectors[row][0];
    
    len = Math.sqrt(n[0] * n[0] + n[1] * n[1] + n[2] * n[2]);
    
    ++ row;
  }

  for (i = 0; i < 3; ++ i){
    this.objectNormal[i] = n[i] / len;
  }

  POS.pseudoInverse(vectors, np, this.objectMatrix);
};

POS.Posit.prototype.pose = function(imagePoints){
  var posRotation1 = [[],[],[]], posRotation2 = [[],[],[]], posTranslation = [],
      rotation1 = [[],[],[]], rotation2 = [[],[],[]], translation1 = [], translation2 = [],
      error1, error2, valid1, valid2, i, j;

  this.pos(imagePoints, posRotation1, posRotation2, posTranslation);

  valid1 = this.isValid(posRotation1, posTranslation);
  if (valid1){
    error1 = this.iterate(imagePoints, posRotation1, posTranslation, rotation1, translation1);
  }else{
    error1 = {euclidean: -1.0, pixels: -1, maximum: -1.0};
  }
  
  valid2 = this.isValid(posRotation2, posTranslation);
  if (valid2){
    error2 = this.iterate(imagePoints, posRotation2, posTranslation, rotation2, translation2);
  }else{
    error2 = {euclidean: -1.0, pixels: -1, maximum: -1.0};
  }

  for (i = 0; i < 3; ++ i){
    for (j = 0; j < 3; ++ j){
      if (valid1){
        translation1[i] -= rotation1[i][j] * this.objectPoints[0][j];
      }
      if (valid2){
        translation2[i] -= rotation2[i][j] * this.objectPoints[0][j];
      }
    }
  }

  return error1.euclidean < error2.euclidean?
    new POS.Pose(error1.pixels, rotation1, translation1, error2.pixels, rotation2, translation2):
    new POS.Pose(error2.pixels, rotation2, translation2, error1.pixels, rotation1, translation1);
};

POS.Posit.prototype.pos = function(imagePoints, rotation1, rotation2, translation){
  var np = this.objectPoints.length, imageVectors = [],
      i0 = [], j0 = [], ivec = [], jvec = [], row1 = [], row2 = [], row3 = [],
      i0i0, j0j0, i0j0, delta, q, lambda, mu, scale, i, j;

  for (i = 0; i < np; ++ i){
    imageVectors[i] = [imagePoints[i].x - imagePoints[0].x,
                       imagePoints[i].y - imagePoints[0].y];
  }

  //i0 and j0
  for (i = 0; i < 3; ++ i){
    i0[i] = 0.0;
    j0[i] = 0.0;
    for (j = 0; j < np; ++ j){
      i0[i] += this.objectMatrix[i][j] * imageVectors[j][0];
      j0[i] += this.objectMatrix[i][j] * imageVectors[j][1];
    }
  }

  i0i0 = i0[0] * i0[0] + i0[1] * i0[1] + i0[2] * i0[2];
  j0j0 = j0[0] * j0[0] + j0[1] * j0[1] + j0[2] * j0[2];
  i0j0 = i0[0] * j0[0] + i0[1] * j0[1] + i0[2] * j0[2];

  //Lambda and mu
  delta = (j0j0 - i0i0) * (j0j0 - i0i0) + 4.0 * (i0j0 * i0j0);
  
  if (j0j0 - i0i0 >= 0.0){
    q = (j0j0 - i0i0 + Math.sqrt(delta) ) / 2.0;
  }else{
    q = (j0j0 - i0i0 - Math.sqrt(delta) ) / 2.0;
  }
  
  if (q >= 0.0){
    lambda = Math.sqrt(q);
    if (0.0 === lambda){
      mu = 0.0;
    }else{
      mu = -i0j0 / lambda;
    }
  }else{
    lambda = Math.sqrt( -(i0j0 * i0j0) / q);
    if (0.0 === lambda){
      mu = Math.sqrt(i0i0 - j0j0);
    }else{
      mu = -i0j0 / lambda;
    }
  }

  //First rotation
  for (i = 0; i < 3; ++ i){
    ivec[i] = i0[i] + lambda * this.objectNormal[i];
    jvec[i] = j0[i] + mu * this.objectNormal[i];
  }
  
  scale = Math.sqrt(ivec[0] * ivec[0] + ivec[1] * ivec[1] + ivec[2] * ivec[2]);
  
  for (i = 0; i < 3; ++ i){
    row1[i] = ivec[i] / scale;
    row2[i] = jvec[i] / scale;
  }
  
  row3[0] = row1[1] * row2[2] - row1[2] * row2[1];
  row3[1] = row1[2] * row2[0] - row1[0] * row2[2];
  row3[2] = row1[0] * row2[1] - row1[1] * row2[0];

  for (i = 0; i < 3; ++ i){
    rotation1[0][i] = row1[i];
    rotation1[1][i] = row2[i];
    rotation1[2][i] = row3[i];
  }

  //Second rotation
  for (i = 0; i < 3; ++ i){
    ivec[i] = i0[i] - lambda * this.objectNormal[i];
    jvec[i] = j0[i] - mu * this.objectNormal[i];
  }
  
  for (i = 0; i < 3; ++ i){
    row1[i] = ivec[i] / scale;
    row2[i] = jvec[i] / scale;
  }
  
  row3[0] = row1[1] * row2[2] - row1[2] * row2[1];
  row3[1] = row1[2] * row2[0] - row1[0] * row2[2];
  row3[2] = row1[0] * row2[1] - row1[1] * row2[0];
  
  for (i = 0; i < 3; ++ i){
    rotation2[0][i] = row1[i];
    rotation2[1][i] = row2[i];
    rotation2[2][i] = row3[i];
  }

  //Translation
  translation[0] = imagePoints[0].x / scale;
  translation[1] = imagePoints[0].y / scale;
  translation[2] = this.focalLength / scale;
};

POS.Posit.prototype.isValid = function(rotation, translation){
  var np = this.objectPoints.length, zmin = Infinity, i = 0, zi;

  for (; i < np; ++ i){
    zi = translation[2] +
      (rotation[2][0] * this.objectVectors[i][0] +
       rotation[2][1] * this.objectVectors[i][1] +
       rotation[2][2] * this.objectVectors[i][2]);
    if (zi < zmin){
      zmin = zi;
    }
  }

  return zmin >= 0.0;
};

POS.Posit.prototype.iterate = function(imagePoints, posRotation, posTranslation, rotation, translation){
  var np = this.objectPoints.length,
      oldSopImagePoints = [], sopImagePoints = [],
      rotation1 = [[],[],[]], rotation2 = [[],[],[]],
      translation1 = [], translation2 = [],
      converged = false, iteration = 0,
      oldImageDifference, imageDifference, factor,
      error, error1, error2, delta, i, j;

  for (i = 0; i < np; ++ i){
    oldSopImagePoints[i] = {x: imagePoints[i].x,
                            y: imagePoints[i].y};
  }
  
  for (i = 0; i < 3; ++ i){
    for (j = 0; j < 3; ++ j){
      rotation[i][j] = posRotation[i][j];
    }
    translation[i] = posTranslation[i];
  }

  for (i = 0; i < np; ++ i){
    factor = 0.0;
    for (j = 0; j < 3; ++ j){
      factor += this.objectVectors[i][j] * rotation[2][j] / translation[2];
    }
    sopImagePoints[i] = {x: (1.0 + factor) * imagePoints[i].x,
                         y: (1.0 + factor) * imagePoints[i].y};
  }

  imageDifference = 0.0;
  
  for (i = 0; i < np; ++ i){
    imageDifference += Math.abs(sopImagePoints[i].x - oldSopImagePoints[i].x);
    imageDifference += Math.abs(sopImagePoints[i].y - oldSopImagePoints[i].y);
  }

  for (i = 0; i < 3; ++ i){
    translation1[i] = translation[i] -
      (rotation[i][0] * this.objectPoints[0][0] +
       rotation[i][1] * this.objectPoints[0][1] +
       rotation[i][2] * this.objectPoints[0][2]);
  }
  
  error = error1 = this.error(imagePoints, rotation, translation1);

  //Convergence
  converged = (0.0 === error1.pixels) || (imageDifference < 0.01);
  
  while( iteration ++ < 100 && !converged ){
  
    for (i = 0; i < np; ++ i){
      oldSopImagePoints[i].x = sopImagePoints[i].x;
      oldSopImagePoints[i].y = sopImagePoints[i].y;
    }

    this.pos(sopImagePoints, rotation1, rotation2, translation);

    for (i = 0; i < 3; ++ i){
      translation1[i] = translation[i] -
        (rotation1[i][0] * this.objectPoints[0][0] +
         rotation1[i][1] * this.objectPoints[0][1] +
         rotation1[i][2] * this.objectPoints[0][2]);
        
      translation2[i] = translation[i] -
        (rotation2[i][0] * this.objectPoints[0][0] +
         rotation2[i][1] * this.objectPoints[0][1] +
         rotation2[i][2] * this.objectPoints[0][2]);
    }

    error1 = this.error(imagePoints, rotation1, translation1);
    error2 = this.error(imagePoints, rotation2, translation2);

    if ( (error1.euclidean >= 0.0) && (error2.euclidean >= 0.0) ){
      if (error2.euclidean < error1.euclidean){
        error = error2;
        for (i = 0; i < 3; ++ i){
          for (j = 0; j < 3; ++ j){
            rotation[i][j] = rotation2[i][j];
          }
        }
      }else{
        error = error1;
        for (i = 0; i < 3; ++ i){
          for (j = 0; j < 3; ++ j){
            rotation[i][j] = rotation1[i][j];
          }
        }
      }
    }

    if ( (error1.euclidean < 0.0) && (error2.euclidean >= 0.0) ){
      error = error2;
      for (i = 0; i < 3; ++ i){
        for (j = 0; j < 3; ++ j){
          rotation[i][j] = rotation2[i][j];
        }
      }
    }
    
    if ( (error2.euclidean < 0.0) && (error1.euclidean >= 0.0) ){
      error = error1;
      for (i = 0; i < 3; ++ i){
        for (j = 0; j < 3; ++ j){
          rotation[i][j] = rotation1[i][j];
        }
      }
    }

    for (i = 0; i < np; ++ i){
      factor = 0.0;
      for (j = 0; j < 3; ++ j){
        factor += this.objectVectors[i][j] * rotation[2][j] / translation[2];
      }
      sopImagePoints[i].x = (1.0 + factor) * imagePoints[i].x;
      sopImagePoints[i].y = (1.0 + factor) * imagePoints[i].y;
    }

    oldImageDifference = imageDifference;
    imageDifference = 0.0;
    
    for (i = 0; i < np; ++ i){
      imageDifference += Math.abs(sopImagePoints[i].x - oldSopImagePoints[i].x);
      imageDifference += Math.abs(sopImagePoints[i].y - oldSopImagePoints[i].y);
    }

    delta = Math.abs(imageDifference - oldImageDifference);

    converged = (0.0 === error.pixels) || (delta < 0.01);
  }
  
  return error;
};

POS.Posit.prototype.error = function(imagePoints, rotation, translation){
  var np = this.objectPoints.length,
      move = [], projection = [], errorvec = [],
      euclidean = 0.0, pixels = 0.0, maximum = 0.0,
      i, j, k;

  if ( !this.isValid(rotation, translation) ){
    return {euclidean: -1.0, pixels: -1, maximum: -1.0};
  }
  
  for (i = 0; i < np; ++ i){
    move[i] = [];
    for (j = 0; j < 3; ++ j){
      move[i][j] = translation[j];
    }
  }
  
  for (i = 0; i < np; ++ i){
    for (j = 0; j < 3; ++ j){
      for (k = 0; k < 3; ++ k){
        move[i][j] += rotation[j][k] * this.objectPoints[i][k];
      }
    }
  }

  for (i = 0; i < np; ++ i){
    projection[i] = [];
    for (j = 0; j < 2; ++ j){
      projection[i][j] = this.focalLength * move[i][j] / move[i][2];
    }
  }
  
  for (i = 0; i < np; ++ i){
    errorvec[i] = [projection[i][0] - imagePoints[i].x,
                   projection[i][1] - imagePoints[i].y];
  }

  for (i = 0; i < np; ++ i){
    euclidean += Math.sqrt(errorvec[i][0] * errorvec[i][0] +
                           errorvec[i][1] * errorvec[i][1]);
                       
    pixels += Math.abs( Math.round(projection[i][0]) - Math.round(imagePoints[i].x) ) +
              Math.abs( Math.round(projection[i][1]) - Math.round(imagePoints[i].y) );
              
    if (Math.abs(errorvec[i][0]) > maximum){
      maximum = Math.abs(errorvec[i][0]);
    }
    if (Math.abs(errorvec[i][1]) > maximum){
      maximum = Math.abs(errorvec[i][1]);
    }
  }

  return {euclidean: euclidean / np, pixels: pixels, maximum: maximum};
};

POS.pseudoInverse = function(a, n, b){
  var w = [], v = [[],[],[]], s = [[],[],[]],
      wmax = 0.0, cn = 0,
      i, j, k;

  SVD.svdcmp(a, n, 3, w, v);

  for (i = 0; i < 3; ++ i){
    if (w[i] > wmax){
      wmax = w[i];
    }
  }

  wmax *= 0.01;

  for (i = 0; i < 3; ++ i){
    if (w[i] < wmax){
      w[i] = 0.0;
    }
  }

  for (j = 0; j < 3; ++ j){
    if (0.0 === w[j]){
      ++ cn;
      for (k = j; k < 2; ++ k){
        for (i = 0; i < n; ++ i){
          a[i][k] = a[i][k + 1];
        }
        for (i = 0; i < 3; ++ i){
          v[i][k] = v[i][k + 1];
        }
      }
    }
  }

  for (j = 0; j < 2; ++ j){
    if (0.0 === w[j]){
      w[j] = w[j + 1];
    }
  }

  for (i = 0; i < 3; ++ i){
    for (j = 0; j < 3 - cn; ++ j){
      s[i][j] = v[i][j] / w[j];
    }
  }
  
  for (i = 0; i < 3; ++ i){
    for (j = 0; j < n; ++ j){
      b[i][j] = 0.0;
      for (k = 0; k < 3 - cn; ++ k){
        b[i][j] += s[i][k] * a[j][k];
      }
    }
  }
};

POS.Pose = function(error1, rotation1, translation1, error2, rotation2, translation2){
  this.bestError = error1;
  this.bestRotation = rotation1;
  this.bestTranslation = translation1;
  this.alternativeError = error2;
  this.alternativeRotation = rotation2;
  this.alternativeTranslation = translation2;
};

}).call(NS);
window.__CPX_LIB=NS;})();/* ==== Cubo Pixel · motor de realidade aumentada ====
   Módulo da app Robô Pixel (São João da Madeira). Cria window.CuboPixel = { mount(el, opts), unmount() }.
   opts: { uid, name, base (pacotes), three (endereço do three.js), gallery: () => Promise<[{title,name,imgs}]>,
           (versão 2: jogos de responder com a face, ordenar, inclinar o cubo, fichas, missões e medalha do pacote)
           onResult({th, an, p}), onExit(), pdf (link do cubo para imprimir), fake (canvas de teste) }
   Reconhece os 6 marcadores do cubo impresso (ArUco 4x4, ids 0–5) com js-aruco2 (MIT) e desenha com three.js. */
(function () {
  if (window.CuboPixel) return;
  var VER = 'cubo2';
  var DEF_BASE = 'https://cdn.jsdelivr.net/gh/socera/cubo-pixel@f63e709';
  var DEF_THREE = 'https://cdn.jsdelivr.net/npm/three@0.170.0';
  var AR = window.__CPX_LIB.AR, POS = window.__CPX_LIB.POS;
  AR.DICTIONARIES.CUBO_PIXEL = { nBits: 16, tau: 3, codeList: [[181, 50], [15, 154], [51, 45], [153, 70], [84, 158], [121, 205]] };
  var CODES = ['1011010100110010', '0000111110011010', '0011001100101101', '1001100101000110', '0101010010011110', '0111100111001101'];
  var FACE_COL = ['#1f70d1', '#f2c218', '#2ea64a', '#d9332b', '#7a4f2e', '#8c5cd6'];
  var FACE_NOME = ['azul', 'amarela', 'verde', 'vermelha', 'castanha', 'roxa'];
  var MK = 0.7; // marcador (4,2 cm) / lado do cubo (6 cm)

  /* ---------- estilo ---------- */
  var css = '.cpx{--or:#e8792b;--bl:#17323f;color:#17323f;font-family:Nunito,system-ui,sans-serif}.cpx *{box-sizing:border-box}' +
    '.cpx .xctop{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:10px}' +
    '.cpx .xctop h2{margin:0;font:800 clamp(24px,4vw,34px)/1.05 "Baloo 2",Nunito,sans-serif}.cpx .xctop h2 b{color:var(--or)}' +
    '.cpx .xcb{font:800 16px "Baloo 2",Nunito,sans-serif;border:0;border-radius:12px;padding:8px 16px;min-height:46px;cursor:pointer;background:var(--or);color:#fff}' +
    '.cpx .xcb.xg{background:#2f5870}.cpx .xcb.xw{background:#fff;color:#17323f;border:2px solid #d5e2e6}.cpx .xcb:disabled{opacity:.5}' +
    '.cpx .xcgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,200px),1fr));gap:12px}' +
    '.cpx .xcc{background:#fff;border:2px solid #d5e2e6;border-radius:18px;padding:14px;cursor:pointer;text-align:left;font:inherit;color:inherit;border-left:8px solid var(--c,#e8792b)}' +
    '.cpx .xcc:hover,.cpx .xcc:focus-visible{border-color:var(--or);outline:none}.cpx .xcc .xci{font-size:34px}.cpx .xcc h3{margin:4px 0 0;font:800 21px "Baloo 2",sans-serif}.cpx .xcc p{margin:2px 0 0;color:#4b6674;font-size:14px}' +
    '.cpx .xnote{color:#4b6674;font-size:14px;margin:8px 2px}.cpx .xmsg{padding:10px 14px;border-radius:12px;background:#eef4f5;margin:8px 0}.cpx .xmsg.xbad{background:#fde3df}' +
    '.cpx .xstage{position:relative;background:#0b1620;border-radius:16px;overflow:hidden;width:100%;touch-action:none;user-select:none}' +
    '.cpx .xstage video,.cpx .xstage canvas{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.cpx .xstage.xmir video,.cpx .xstage.xmir canvas.xgl,.cpx .xstage.xmir canvas.xfk{transform:scaleX(-1)}' +
    '.cpx .xhint{position:absolute;left:50%;top:12px;transform:translateX(-50%);background:#17323fdd;color:#fff;border-radius:12px;padding:6px 14px;font-weight:800;font-size:15px;pointer-events:none;white-space:nowrap}' +
    '.cpx .xchip{position:absolute;right:10px;bottom:10px;border-radius:12px;padding:6px 12px;font-weight:800;color:#fff;pointer-events:none}' +
    '.cpx .xring{position:absolute;left:50%;top:50%;width:90px;height:90px;margin:-45px 0 0 -45px;border-radius:50%;pointer-events:none;background:conic-gradient(#ffd23f var(--p,0%),#ffffff33 0)}' +
    '.cpx .xbar{display:flex;gap:8px;flex-wrap:wrap;margin:8px 0}.cpx .xinfo{background:#fff;border:2px solid #d5e2e6;border-radius:16px;padding:12px 14px;margin-top:8px}' +
    '.cpx .xinfo h3{margin:0 0 4px;font:800 22px "Baloo 2",sans-serif}.cpx .xinfo p{margin:0 0 6px}.cpx .xinfo .xsab{background:#fff7d6;border-radius:10px;padding:8px 10px;color:#5b4a00}' +
    '.cpx .xficha{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:6px;margin-top:6px}.cpx .xficha div{background:#eef4f5;border-radius:10px;padding:6px 8px;font-size:14px}.cpx .xficha b{display:block;color:var(--or);font-size:12px;text-transform:uppercase}' +
    '.cpx .xmodal{position:absolute;inset:0;background:#0b1620cc;display:flex;align-items:center;justify-content:center;padding:14px}.cpx .xmodal>div{background:#fff;border-radius:18px;padding:16px;max-width:420px;width:100%}' +
    '.cpx .xmodal h3{margin:0 0 10px;font:800 21px "Baloo 2",sans-serif}.cpx .xmodal .xop{display:block;width:100%;margin:6px 0;text-align:left}.cpx .xmodal .xop.xok{background:#2fa66a}.cpx .xmodal .xop.xno{background:#e0533d}' +
    '.cpx .xg2{position:absolute;inset:0;width:100%;height:100%;z-index:2}.cpx .xtb{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin:8px 0}.cpx .xtb .xcb{min-width:64px;font-size:22px;touch-action:none}' +
    '.cpx .xprog{background:#fff;border:2px solid #d5e2e6;border-left:8px solid var(--c,#2f8fd6);border-radius:16px;padding:10px 14px;margin-bottom:10px}.cpx .xprog h3{margin:0 0 6px;font:800 19px "Baloo 2",sans-serif}' +
    '.cpx .xpl{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:6px}.cpx .xpl div{background:#eef4f5;border-radius:10px;padding:6px 10px;font-size:14px;font-weight:700}.cpx .xpl div.ok{background:#dff5e6}' +
    '.cpx .xpb{height:8px;background:#d5e2e6;border-radius:6px;overflow:hidden;margin-top:4px}.cpx .xpb i{display:block;height:100%;background:#2fa66a}' +
    '.cpx .xsect{font:800 15px Nunito,sans-serif;color:#4b6674;margin:14px 2px 6px;text-transform:uppercase;letter-spacing:.04em}' +
    '.cpx .xfc{background:#fff;border:2px solid #d5e2e6;border-radius:16px;padding:12px 14px;margin:8px 0}.cpx .xfc h3{margin:0 0 4px;font:800 20px "Baloo 2",sans-serif}.cpx .xfc ul,.cpx .xfc ol{margin:4px 0 8px;padding-left:22px}.cpx .xfc li{margin:3px 0}' +
    '.cpx .xfc .xwarn{background:#fde3df;border-radius:10px;padding:6px 10px;font-size:14px;font-weight:700}.cpx .xchk{display:flex;align-items:center;gap:10px;background:#fff;border:2px solid #d5e2e6;border-radius:14px;padding:10px 12px;margin:6px 0;font-weight:700;cursor:pointer}' +
    '.cpx .xchk input{width:26px;height:26px;accent-color:#2fa66a}.cpx .xchk.ok{background:#dff5e6;border-color:#2fa66a}.cpx .xmc{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:8px}' +
    '.cpx .xmc label{background:#fff;border:2px solid #d5e2e6;border-left:8px solid var(--c);border-radius:12px;padding:8px;font-weight:800;font-size:14px;display:flex;flex-direction:column;gap:4px}.cpx .xmc select{font:700 14px Nunito,sans-serif;padding:4px;border-radius:8px}.cpx .xmc img{width:100%;height:80px;object-fit:contain;background:#f4f8fa;border-radius:8px}' +
    '.cpx .xstars{font-size:34px;letter-spacing:4px}.cpx .xqimg{max-width:100%;max-height:150px;border-radius:10px;display:block;margin:4px 0}' +
    '.cpx .xfaces{display:flex;gap:6px;flex-wrap:wrap}.cpx .xfaces span{display:inline-flex;align-items:center;gap:4px;font-size:13px;background:#eef4f5;border-radius:8px;padding:3px 8px}.cpx .xfaces i{width:14px;height:14px;border-radius:4px;display:inline-block}';
  function addCss() { if (document.getElementById('cpxCss')) return; var s = document.createElement('style'); s.id = 'cpxCss'; s.textContent = css; document.head.appendChild(s); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  /* ---------- estado ---------- */
  var ROOT = null, OPTS = {}, BASE = DEF_BASE, T = null, CUR = null, CAT = null, MAN = {}, SCORE = null;
  var muted = false; try { muted = localStorage.getItem('cpx_mudo') === '1'; } catch (e) { }

  /* ---------- three.js, carregado só quando é preciso (fica em cache no navegador) ---------- */
  function loadThree() {
    if (T) return Promise.resolve(T);
    var p = OPTS.importThree ? OPTS.importThree() : Promise.all([
      import(/* @vite-ignore */ (OPTS.three || DEF_THREE) + '/+esm'),
      import((OPTS.three || DEF_THREE) + '/examples/jsm/loaders/GLTFLoader.js/+esm'),
      import((OPTS.three || DEF_THREE) + '/examples/jsm/libs/meshopt_decoder.module.js/+esm')
    ]).then(function (m) { return { THREE: m[0], GLTFLoader: m[1].GLTFLoader, MeshoptDecoder: m[2].MeshoptDecoder }; });
    return p.then(function (x) { T = x; return T; });
  }
  function getJSON(u) { return fetch(u).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }); }

  /* ---------- desenho de uma face do cubo (igual ao PDF) ---------- */
  function faceCanvas(i, px) {
    px = px || 256; var c = document.createElement('canvas'); c.width = c.height = px; var g = c.getContext('2d'), u = px / 6;
    g.fillStyle = FACE_COL[i]; g.fillRect(0, 0, px, px);
    var q = (4.2 + .9) * u, o = (px - q) / 2; g.fillStyle = '#fff'; g.fillRect(o, o, q, q);
    var m = 4.2 * u, mo = (px - m) / 2, md = m / 6; g.fillStyle = '#000'; g.fillRect(mo, mo, m, m); g.fillStyle = '#fff';
    for (var y = 0; y < 4; y++) for (var x = 0; x < 4; x++) if (CODES[i][y * 4 + x] === '1') g.fillRect(mo + (x + 1) * md, mo + (y + 1) * md, md + .5, md + .5);
    g.fillStyle = '#fff'; g.font = '800 ' + Math.round(px * .1) + 'px sans-serif'; g.fillText(String(i + 1), px * .03, px * .1);
    return c;
  }

  /* ---------- geometria do cubo: referencial de cada face (x, y no papel; n para fora) ---------- */
  var FACES = [
    { x: [1, 0, 0], y: [0, 1, 0], n: [0, 0, 1] }, { x: [0, 0, -1], y: [0, 1, 0], n: [1, 0, 0] },
    { x: [-1, 0, 0], y: [0, 1, 0], n: [0, 0, -1] }, { x: [0, 0, 1], y: [0, 1, 0], n: [-1, 0, 0] },
    { x: [1, 0, 0], y: [0, 0, -1], n: [0, 1, 0] }, { x: [1, 0, 0], y: [0, 0, 1], n: [0, -1, 0] }];
  var FINV = null;
  function faceMats(THREE) {
    if (FINV) return FINV;
    FINV = FACES.map(function (f) {
      var m = new THREE.Matrix4().makeBasis(new THREE.Vector3().fromArray(f.x), new THREE.Vector3().fromArray(f.y), new THREE.Vector3().fromArray(f.n));
      m.setPosition(f.n[0] * .5, f.n[1] * .5, f.n[2] * .5); return m.clone().invert();
    });
    return FINV;
  }

  /* ---------- menu principal ---------- */
  function top(title, back) {
    return '<div class="xctop"><button class="xcb xg" data-x="' + back + '">← ' + (back === 'exit' ? 'Voltar' : 'Pacotes') + '</button><h2>' + title + '</h2>' +
      '<button class="xcb xg" data-x="mute">' + (muted ? '🔇 Som' : '🔊 Som') + '</button></div>';
  }
  function menu() {
    stopAR(); ROOT.innerHTML = top('Cubo <b>Pixel</b>', 'exit') + '<p class="xmsg">A carregar os pacotes…</p>';
    (CAT ? Promise.resolve(CAT) : getJSON(BASE + '/pacotes/catalogo.json').then(function (c) { CAT = c; return c; })).then(function (c) {
      var h = top('Cubo <b>Pixel</b>', 'exit') + '<p class="xnote">Escolhe o que queres ver no teu cubo. Depois mostra o cubo à câmara!</p><div class="xcgrid">';
      c.pacotes.forEach(function (p) { h += '<button class="xcc" style="--c:' + esc(p.cor) + '" data-p="' + esc(p.id) + '"><span class="xci">' + esc(p.icone) + '</span><h3>' + esc(p.titulo) + '</h3><p>' + esc(p.descricao) + '</p></button>'; });
      h += '<button class="xcc" style="--c:#8c5cd6" data-p="__galeria"><span class="xci">🎨</span><h3>Desenhos da turma</h3><p>Os desenhos da galeria aparecem no teu cubo.</p></button></div>' +
        '<p class="xnote">Ainda não tens cubo? ' + (OPTS.pdf ? '<a href="' + esc(OPTS.pdf) + '" target="_blank" rel="noopener">Imprime o Cubo Pixel</a> ou ' : '') + 'escolhe um pacote e usa o modo <b>sem câmara</b>.</p>';
      ROOT.innerHTML = h;
    }).catch(function () { ROOT.innerHTML = top('Cubo <b>Pixel</b>', 'exit') + '<p class="xmsg xbad">Não foi possível abrir o Cubo Pixel: a ligação à internet está fraca. Tenta daqui a pouco.</p>'; });
  }
  function pack(id) {
    stopAR();
    if (id === '__galeria') return galeria();
    ROOT.innerHTML = top('A abrir…', 'menu') + '<p class="xmsg">A carregar o pacote…</p>';
    (MAN[id] ? Promise.resolve(MAN[id]) : getJSON(BASE + '/pacotes/' + id + '/manifest.json').then(function (m) { m._dir = BASE + '/pacotes/' + id + '/'; MAN[id] = m; return m; })).then(function (m) {
      var h = top(esc(m.icone) + ' ' + esc(m.titulo), 'menu') + '<p class="xnote">' + esc(m.descricao) + '</p>' + progCard(m), sec = null, open = false;
      m.conjuntos.forEach(function (c, i) {
        if (!open || c.secao !== sec) { if (open) h += '</div>'; sec = c.secao; h += (sec ? '<p class="xsect">' + esc(sec) + '</p>' : '') + '<div class="xcgrid">'; open = true; }
        h += conjCard(m, c, i);
      });
      if (open) h += '</div>';
      if (m.imprimir) h += '<p class="xnote">🖨️ <a href="' + esc(m._dir + m.imprimir) + '" target="_blank" rel="noopener">' + esc(m.imprimir_txt || 'Imprimir o cubo deste pacote') + '</a></p>';
      ROOT.innerHTML = h;
      ROOT.querySelectorAll('[data-c]').forEach(function (b) { b.onclick = function () { openConj(m, m.conjuntos[+b.dataset.c]); }; });
    }).catch(function () { ROOT.innerHTML = top('Pacote', 'menu') + '<p class="xmsg xbad">Não foi possível abrir este pacote agora. Verifica a ligação à internet.</p>'; });
  }
  function galeria() {
    ROOT.innerHTML = top('🎨 Desenhos da turma', 'menu') + '<p class="xmsg">A carregar os desenhos…</p>';
    var g = OPTS.gallery ? OPTS.gallery() : Promise.resolve([]);
    g.then(function (list) {
      list = (list || []).filter(function (x) { return x && x.imgs && x.imgs.length; }).slice(0, 6);
      if (!list.length) { ROOT.innerHTML = top('🎨 Desenhos da turma', 'menu') + '<p class="xmsg">Ainda não há desenhos na galeria. Faz um desenho na secção «Desenho» e envia-o para a galeria!</p>'; return; }
      var m = { id: 'galeria', titulo: 'Desenhos da turma', icone: '🎨', cor: '#8c5cd6', _dir: '', itens: {} }, faces = [];
      list.forEach(function (d, i) { var k = 'd' + i; faces.push(k); m.itens[k] = { nome: d.title || 'Desenho', tipo: 'desenho', imgs: d.imgs, legenda: 'Desenho de ' + (d.name || 'um colega') + '.' }; });
      while (faces.length < 6) faces.push(faces[faces.length % list.length]);
      startAR(m, { titulo: 'Galeria da turma', faces: faces });
    }).catch(function () { ROOT.innerHTML = top('🎨 Desenhos da turma', 'menu') + '<p class="xmsg xbad">Não foi possível ler a galeria agora.</p>'; });
  }

  /* ---------- progresso e medalha do pacote (guardado neste computador) ---------- */
  function progKey(id) { return 'cpx_prog_' + (OPTS.uid || 'anon') + '_' + id; }
  function getProg(id) { var p = null; try { p = JSON.parse(localStorage.getItem(progKey(id))); } catch (e) { } p = p || {}; ['d', 'j', 'f', 'mi'].forEach(function (k) { p[k] = p[k] || {}; }); return p; }
  function setProg(id, p) { try { localStorage.setItem(progKey(id), JSON.stringify(p)); } catch (e) { } }
  function report(r) { if (OPTS.onResult) try { OPTS.onResult(r); } catch (e) { } }
  function medalRows(m, p) {
    var M = m.medalha; return [
      ['❓', 'Acertar nos ' + M.desafios + ' desafios das cenas', Object.keys(p.d).length, M.desafios],
      ['🎮', 'Acabar ' + M.jogos + ' jogos diferentes', Object.keys(p.j).length, M.jogos],
      ['🧪', 'Fazer ' + M.fichas + ' experiência', Object.keys(p.f).length, M.fichas],
      ['🚿', 'Completar a missão em casa', Object.keys(p.mi).length, M.missao]];
  }
  function medalCheck(m) {
    if (!m.medalha) return false; var p = getProg(m.id); if (p.medal) return false;
    var ok = medalRows(m, p).every(function (r) { return r[2] >= r[3]; }); if (!ok) return false;
    p.medal = Date.now(); setProg(m.id, p); report({ th: 'Cubo Pixel · ' + m.titulo, an: '🏅 Medalha ' + m.medalha.nome, p: 100 });
    var md = document.createElement('div'); md.className = 'xmodal'; md.style.position = 'fixed'; md.style.zIndex = 50;
    md.innerHTML = '<div style="text-align:center"><div style="font-size:64px">' + esc(m.medalha.ic) + '</div><h3>Ganhaste a medalha<br>«' + esc(m.medalha.nome) + '»!</h3><p>' + esc(m.medalha.txt || '') + '</p><button class="xcb" data-close>Boa!</button></div>';
    md.onclick = function (e) { if (e.target.closest('[data-close]')) md.remove(); }; (ROOT || document.body).appendChild(md); return true;
  }
  function progCard(m) {
    if (!m.medalha) return ''; var p = getProg(m.id), rows = medalRows(m, p), done = rows.filter(function (r) { return r[2] >= r[3]; }).length;
    return '<div class="xprog" style="--c:' + esc(m.cor) + '"><h3>' + esc(m.medalha.ic) + ' Medalha «' + esc(m.medalha.nome) + '» ' + (p.medal ? '· ✅ ganha!' : '· ' + done + '/4') + '</h3><div class="xpl">' +
      rows.map(function (r) { var ok = r[2] >= r[3]; return '<div class="' + (ok ? 'ok' : '') + '">' + r[0] + ' ' + esc(r[1]) + ' <small>(' + Math.min(r[2], r[3]) + '/' + r[3] + ')</small><div class="xpb"><i style="width:' + Math.round(Math.min(1, r[2] / r[3]) * 100) + '%"></i></div></div>'; }).join('') + '</div></div>';
  }
  var MODO_IC = { sequencia: '🎲', resposta: '🎯', ordem: '🔁', termometro: '🌡️', labirinto: '🌀', chuva: '🌧️', fichas: '🧪', missao: '🚿', meuciclo: '🎨', galeria: '📷' };
  function conjCard(m, c, i) {
    var md = c.modo || 'sequencia', chips = '';
    if (c.faces && md !== 'resposta' && md !== 'ordem') chips = c.faces.map(function (f, k) { var it = m.itens[f]; return '<span><i style="background:' + FACE_COL[k] + '"></i>' + esc(it ? it.nome : f) + '</span>'; }).join('');
    if (md === 'resposta' && c.rotulos) chips = Object.keys(c.rotulos).map(function (k) { return '<span><i style="background:' + FACE_COL[+k] + '"></i>' + esc(c.rotulos[k]) + '</span>'; }).join('');
    var p = getProg(m.id), feito = p.j[c.id] ? ' <small style="color:#2fa66a">✅ feito</small>' : '';
    return '<button class="xcc" style="--c:' + esc(c.cor || m.cor) + '" data-c="' + i + '"><h3>' + (c.icone || MODO_IC[md] || '') + ' ' + esc(c.titulo) + feito + '</h3>' + (c.instrucao ? '<p>' + esc(c.instrucao) + '</p>' : '') + (chips ? '<div class="xfaces" style="margin-top:6px">' + chips + '</div>' : '') + '</button>';
  }
  function openConj(m, c) {
    var md = c.modo || 'sequencia';
    if (md === 'fichas') return fichas(m, c); if (md === 'missao') return missao(m, c); if (md === 'meuciclo') return meuCiclo(m, c);
    startAR(m, c);
  }
  /* --- experiências (fichas para fazer em casa ou na escola) --- */
  function fichas(m, c) {
    stopAR(); var p = getProg(m.id);
    ROOT.innerHTML = '<div class="xctop"><button class="xcb xg" data-x="pack" data-id="' + esc(m.id) + '">← ' + esc(m.titulo) + '</button><h2>' + esc(c.titulo) + '</h2><span></span></div><p class="xnote">' + esc(c.instrucao || '') + '</p>' +
      c.fichas.map(function (f, i) {
        return '<div class="xfc" data-f="' + i + '"><h3>' + esc(f.ic) + ' ' + esc(f.titulo) + (p.f[f.id] ? ' <small style="color:#2fa66a">✅ feita</small>' : '') + '</h3>' +
          (f.adulto ? '<p class="xwarn">⚠️ ' + esc(f.adulto) + '</p>' : '') + '<b>Precisas de:</b><ul>' + f.material.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' +
          '<b>Como fazer:</b><ol>' + f.passos.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol>' +
          '<b>❓ ' + esc(f.q.p) + '</b><div class="xbar">' + f.q.o.map(function (o, k) { return '<button class="xcb xg" data-fo="' + k + '">' + esc(o) + '</button>'; }).join('') + '</div><p class="xsab" data-fr hidden style="background:#fff7d6;border-radius:10px;padding:8px 10px"></p></div>';
      }).join('');
    ROOT.querySelectorAll('[data-fo]').forEach(function (b) {
      b.onclick = function () {
        var card = b.closest('[data-f]'), f = c.fichas[+card.dataset.f], k = +b.dataset.fo, ok = k === f.q.c, r = card.querySelector('[data-fr]');
        card.querySelectorAll('[data-fo]').forEach(function (x) { x.style.background = +x.dataset.fo === f.q.c ? '#2fa66a' : (x === b ? '#e0533d' : ''); });
        r.hidden = false; r.textContent = (ok ? '🎉 Certo! ' : '🔎 Quase! ') + f.q.e;
        var pp = getProg(m.id); pp.f[f.id] = 1; setProg(m.id, pp); report({ th: 'Cubo Pixel · ' + m.titulo, an: 'Experiência: ' + f.titulo, p: ok ? 100 : 50 }); medalCheck(m);
      };
    });
  }
  /* --- missão em casa (com a família) --- */
  function missao(m, c) {
    stopAR(); var p = getProg(m.id);
    var draw = function () {
      var n = Object.keys(p.mi).length;
      ROOT.innerHTML = '<div class="xctop"><button class="xcb xg" data-x="pack" data-id="' + esc(m.id) + '">← ' + esc(m.titulo) + '</button><h2>' + esc(c.titulo) + '</h2><span></span></div><p class="xnote">' + esc(c.instrucao || '') + '</p>' +
        c.desafios.map(function (d, i) { var ok = !!p.mi[d.id]; return '<label class="xchk ' + (ok ? 'ok' : '') + '"><input type="checkbox" data-mi="' + i + '" ' + (ok ? 'checked' : '') + '><span style="font-size:26px">' + esc(d.ic) + '</span><span>' + esc(d.t) + '<br><small class="xnote" style="margin:0">' + esc(d.d || '') + '</small></span></label>'; }).join('') +
        '<p class="xmsg">' + (n >= c.desafios.length ? '🎉 Missão completa! Obrigado por ajudares a poupar água.' : 'Já fizeste ' + n + ' de ' + c.desafios.length + '.') + '</p>';
      ROOT.querySelectorAll('[data-mi]').forEach(function (x) {
        x.onchange = function () {
          var d = c.desafios[+x.dataset.mi]; if (x.checked) p.mi[d.id] = Date.now(); else delete p.mi[d.id]; setProg(m.id, p);
          if (Object.keys(p.mi).length >= c.desafios.length && !p.miDone) { p.miDone = 1; setProg(m.id, p); report({ th: 'Cubo Pixel · ' + m.titulo, an: 'Missão: ' + c.titulo, p: 100 }); }
          draw(); medalCheck(m);
        };
      });
    }; draw();
  }
  /* --- o meu ciclo da água: os desenhos da galeria nas faces do cubo --- */
  function meuCiclo(m, c) {
    stopAR(); ROOT.innerHTML = '<div class="xctop"><button class="xcb xg" data-x="pack" data-id="' + esc(m.id) + '">← ' + esc(m.titulo) + '</button><h2>' + esc(c.titulo) + '</h2><span></span></div><p class="xmsg">A carregar os desenhos…</p>';
    (OPTS.gallery ? OPTS.gallery() : Promise.resolve([])).then(function (list) {
      list = (list || []).filter(function (x) { return x && x.imgs && x.imgs.length; }).slice(0, 40);
      var key = 'cpx_meu_' + (OPTS.uid || 'anon') + '_' + m.id, sel = {}; try { sel = JSON.parse(localStorage.getItem(key)) || {}; } catch (e) { }
      var fases = c.fases;
      if (!list.length) { ROOT.querySelector('.xmsg').textContent = 'Ainda não tens desenhos na galeria. Faz um desenho de cada fase do ciclo da água na secção «Desenho» e envia-os para a galeria!'; return; }
      var h = '<p class="xnote">' + esc(c.instrucao || '') + '</p><div class="xmc">' + fases.map(function (f, k) {
        var it = m.itens[f], v = sel[f] != null ? sel[f] : -1;
        return '<label style="--c:' + FACE_COL[k] + '">' + esc(it.nome) + '<img data-im="' + k + '" alt="" ' + (v >= 0 && list[v] ? 'src="' + esc(list[v].imgs[0]) + '"' : '') + '><select data-sf="' + k + '"><option value="-1">— escolhe um desenho —</option>' +
          list.map(function (d, i) { return '<option value="' + i + '" ' + (i === v ? 'selected' : '') + '>' + esc(d.title || 'Desenho ' + (i + 1)) + (d.name ? ' · ' + esc(d.name) : '') + '</option>'; }).join('') + '</select></label>';
      }).join('') + '</div><div class="xbar"><button class="xcb" data-go>📦 Ver no meu cubo</button></div>';
      ROOT.querySelector('.xmsg').outerHTML = h;
      ROOT.querySelectorAll('[data-sf]').forEach(function (s) { s.onchange = function () { var k = +s.dataset.sf, v = +s.value; sel[fases[k]] = v; try { localStorage.setItem(key, JSON.stringify(sel)); } catch (e) { } var im = ROOT.querySelector('[data-im="' + k + '"]'); if (v >= 0) im.src = list[v].imgs[0]; else im.removeAttribute('src'); }; });
      ROOT.querySelector('[data-go]').onclick = function () {
        var mm = { id: m.id, titulo: m.titulo, icone: m.icone, cor: m.cor, _dir: m._dir, itens: {} }, faces = [];
        fases.forEach(function (f, k) { var v = sel[f], it = m.itens[f], nk = 'meu_' + f; faces.push(nk); mm.itens[nk] = v != null && v >= 0 && list[v] ? { nome: it.nome, tipo: 'desenho', imgs: list[v].imgs, legenda: it.legenda } : { nome: it.nome, modelo: it.modelo, tipo: it.tipo, legenda: it.legenda }; });
        mm._back = m.id; var pp = getProg(m.id); pp.j[c.id] = 1; setProg(m.id, pp); medalCheck(m);
        startAR(mm, { titulo: c.titulo, faces: faces });
      };
    }).catch(function () { ROOT.querySelector('.xmsg').textContent = 'Não foi possível ler a galeria agora.'; });
  }

  /* ---------- palco de realidade aumentada ---------- */
  function startAR(m, conj) {
    var sep = conj.modo === 'separar';
    ROOT.innerHTML = '<div class="xctop"><button class="xcb xg" data-x="pack" data-id="' + esc(m._back || m.id) + '">← ' + esc(m.titulo) + '</button><h2>' + esc(conj.titulo) + '</h2><button class="xcb xg" data-x="mute">' + (muted ? '🔇 Som' : '🔊 Som') + '</button></div>' +
      '<div class="xstage"><p class="xhint">A preparar…</p></div>' +
      '<div class="xbar"><button class="xcb xw" data-v="modo">' + (sep ? '' : '✋ Segurar') + '</button><button class="xcb xw" data-v="cam">📷 Mudar câmara</button><button class="xcb xw" data-v="nocam">🖐️ Sem câmara</button>' + (m._dir ? '<button class="xcb xw" data-v="prep">⬇️ Preparar pacote</button>' : '') + '</div>' +
      '<div class="xinfo" hidden></div>';
    if (conj.modo && conj.modo !== 'sequencia') ROOT.querySelector('[data-v="modo"]').remove();
    var stage = ROOT.querySelector('.xstage'), hint = ROOT.querySelector('.xhint'), info = ROOT.querySelector('.xinfo');
    stage.style.aspectRatio = '4 / 3';
    loadThree().then(function (L) { if (!ROOT || !stage.isConnected) return; try { CUR = arSession(L, m, conj, stage, hint, info); } catch (e) { hint.textContent = 'Ups, houve um erro a abrir esta atividade.'; if (window.console) console.error(e); } })
      .catch(function () { hint.textContent = 'Sem ligação: não foi possível carregar o 3D.'; });
  }
  function stopAR() { if (CUR) { try { CUR.stop(); } catch (e) { } CUR = null; } reportScore(); }
  function reportScore() {
    if (SCORE && SCORE.n && OPTS.onResult) { try { OPTS.onResult({ th: 'Cubo Pixel · ' + SCORE.pack, an: SCORE.conj, p: Math.round(SCORE.ok / SCORE.n * 100) }); } catch (e) { } }
    SCORE = null;
  }

  function arSession(L, m, conj, stage, hint, info) {
    var THREE = L.THREE, alive = true, Lst = [];
    function on(t, ev, fn, o) { t.addEventListener(ev, fn, o); Lst.push([t, ev, fn, o]); }
    SCORE = { pack: m.titulo, conj: conj.titulo, ok: 0, n: 0 };
    var GM = conj.modo || 'sequencia', sep = GM === 'separar', resp = GM === 'resposta', ord = GM === 'ordem', tilt = ['termometro', 'labirinto', 'chuva'].indexOf(GM) >= 0, game = sep || resp || ord || tilt;
    var DW = 320, DH = 240, F = DW * 0.9; // resolução de deteção e distância focal (em píxeis)
    var renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.domElement.className = 'xgl'; stage.appendChild(renderer.domElement);
    var scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(2 * Math.atan(DH / 2 / F) * 180 / Math.PI, DW / DH, .05, 200);
    scene.add(new THREE.HemisphereLight(0xffffff, 0x667788, 2.2)); var dl = new THREE.DirectionalLight(0xffffff, 2); dl.position.set(2, 4, 3); scene.add(dl);
    var anchor = new THREE.Group(); anchor.matrixAutoUpdate = false; scene.add(anchor);       // segue o cubo (rotação completa)
    var float = new THREE.Group(); scene.add(float);                                           // flutua por cima do cubo, sempre direito
    var virtCube = null, mode = 'faces', faceNow = -1, faceCand = -1, faceCnt = 0, lostT = 0, seen = false;
    var loader = new L.GLTFLoader(); loader.setMeshoptDecoder(L.MeshoptDecoder);
    var cache = {}, mixers = [], clock = new THREE.Clock();
    var det = new AR.Detector({ dictionaryName: 'CUBO_PIXEL', maxHammingDistance: 3 }), posit = new POS.Posit(MK, F);
    var dc = document.createElement('canvas'); dc.width = DW; dc.height = DH; var dg = dc.getContext('2d', { willReadFrequently: true });
    var HW = 480, HH = 360, hc = document.createElement('canvas'); hc.width = HW; hc.height = HH; var hg = hc.getContext('2d', { willReadFrequently: true });
    var src = null, video = null, stream = null, facing = 'environment', noCam = false;
    var sm = { p: new THREE.Vector3(), q: new THREE.Quaternion(), ok: false };

    function resize() { var r = stage.getBoundingClientRect(); renderer.setSize(r.width, r.height, false); }
    resize(); on(window, 'resize', resize);

    /* --- conteúdo de cada face --- */
    function norm(o, size) {
      var b = new THREE.Box3().setFromObject(o), s = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3()), k = size / Math.max(s.x, s.y, s.z || 1e-6);
      var g = new THREE.Group(); o.position.sub(c); o.position.y += s.y / 2; g.add(o); g.scale.setScalar(k);
      var w = new THREE.Group(); w.add(g); w.userData.h = s.y * k; return w;   // w: escala da animação de entrada; g: tamanho normalizado
    }
    function pixelBot() {
      var M = function (c) { return new THREE.MeshStandardMaterial({ color: c, flatShading: true }); }, g = new THREE.Group();
      var add = function (geo, mat, x, y, z) { var o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); g.add(o); return o; };
      add(new THREE.BoxGeometry(.9, .7, .6), M('#e8792b'), 0, .75, 0); add(new THREE.BoxGeometry(.55, .3, .05), M('#17323f'), .05, .8, .31);
      add(new THREE.BoxGeometry(.1, .12, .02), M('#7fe0ff'), -.05, .8, .34); add(new THREE.BoxGeometry(.1, .12, .02), M('#7fe0ff'), .15, .8, .34);
      add(new THREE.CylinderGeometry(.03, .03, .2), M('#17323f'), 0, 1.2, 0); add(new THREE.SphereGeometry(.07), M('#ffd23f'), 0, 1.32, 0);
      add(new THREE.BoxGeometry(.8, .3, .5), M('#f39a52'), 0, .3, 0);
      [-.3, .3].forEach(function (x) { var w = add(new THREE.CylinderGeometry(.18, .18, .12, 16), M('#25313a'), x, .15, .28); w.rotation.x = Math.PI / 2; });
      return g;
    }
    function build(key) {
      if (cache[key]) return cache[key];
      var it = m.itens[key] || {}, P;
      if (it.tipo === 'esfera') {
        P = new Promise(function (res) {
          new THREE.TextureLoader().load(m._dir + it.textura, function (tx) {
            tx.colorSpace = THREE.SRGBColorSpace; var g = new THREE.Group(), mat = it.brilho ? new THREE.MeshBasicMaterial({ map: tx }) : new THREE.MeshStandardMaterial({ map: tx, roughness: .9 });
            var sph = new THREE.Mesh(new THREE.SphereGeometry(.5, 40, 28), mat); sph.position.y = .5; g.add(sph); g.userData.spin = sph;
            if (it.inclinacao) sph.rotation.z = it.inclinacao * Math.PI / 180;
            if (it.aneis) new THREE.TextureLoader().load(m._dir + it.aneis, function (rt) {
              rt.colorSpace = THREE.SRGBColorSpace; var geo = new THREE.RingGeometry(.62, 1.05, 64, 1), pos = geo.attributes.position, uv = geo.attributes.uv, v = new THREE.Vector3();
              for (var i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i); uv.setXY(i, (v.length() - .62) / .43, .5); }
              var ring = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: rt, transparent: true, side: THREE.DoubleSide })); ring.rotation.x = -Math.PI / 2 + .45; ring.position.y = .5; g.add(ring);
            });
            res(norm(g, it.aneis ? 1.3 : 1.05));
          }, undefined, function () { res(norm(pixelBot(), 1)); });
        });
      } else if (it.tipo === 'desenho' || it.tipo === 'foto') {
        var srcs = it.foto ? [m._dir + it.foto] : it.imgs;
        P = new Promise(function (res) {
          var img = new Image(); img.onload = function () {
            var tx = new THREE.Texture(img); tx.needsUpdate = true; tx.colorSpace = THREE.SRGBColorSpace; var a = img.width / img.height || 1, w = a >= 1 ? 1 : a, h = a >= 1 ? 1 / a : 1;
            var g = new THREE.Group(), frame = new THREE.Mesh(new THREE.BoxGeometry(w + .08, h + .08, .05), new THREE.MeshStandardMaterial({ color: '#ffffff' }));
            var pic = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tx })); pic.position.z = .026;
            var back = pic.clone(); back.rotation.y = Math.PI; back.position.z = -.026; frame.add(pic, back); frame.position.y = (h + .08) / 2; g.add(frame);
            if (srcs.length > 1) { var k = 0, ims = srcs.map(function (s) { var x = new Image(); x.src = s; return x; }); g.userData.anim = setInterval(function () { k = (k + 1) % ims.length; if (ims[k].complete) { tx.image = ims[k]; tx.needsUpdate = true; } }, 350); }
            res(norm(g, 1.2));
          }; img.onerror = function () { res(norm(pixelBot(), 1)); }; img.crossOrigin = 'anonymous'; img.src = srcs[0];
        });
      } else if (it.modelo) {
        P = loader.loadAsync(m._dir + it.modelo).then(function (gl) {
          var g = norm(gl.scene, it.tipo === 'cena' ? 1.5 : 1.15);
          if (gl.animations && gl.animations.length) { var mx = new THREE.AnimationMixer(gl.scene); gl.animations.forEach(function (a) { mx.clipAction(a).play(); }); g.userData.mixer = mx; }
          return g;
        }).catch(function () { return norm(pixelBot(), 1); });
      } else P = Promise.resolve(norm(pixelBot(), 1));
      cache[key] = P; return P;
    }
    var shown = null, shownKey = null, wantKey = null;
    function show(key) {
      if (key === wantKey) return; wantKey = key;
      build(key).then(function (o) {
        if (!alive || wantKey !== key) return;
        if (shown) { shown.parent && shown.parent.remove(shown); var i = mixers.indexOf(shown.userData.mixer); if (i >= 0) mixers.splice(i, 1); }
        shown = o; shownKey = key; (mode === 'segurar' ? anchor : float).add(o); o.position.set(0, 0, 0); o.rotation.set(0, 0, 0);
        if (o.userData.mixer) mixers.push(o.userData.mixer);
        o.scale.multiplyScalar(1); pop = 0; showInfo(key);
      });
    }
    var pop = 1;

    /* --- painel de informação --- */
    function showInfo(key) {
      if (game) return;
      var it = m.itens[key] || {}; info.hidden = false;
      var f = it.ficha ? '<div class="xficha">' + [['classe', 'Classe'], ['revestimento', 'Revestimento'], ['alimentacao', 'Alimentação'], ['locomocao', 'Locomoção'], ['reproducao', 'Reprodução'], ['habitat', 'Onde vive']]
        .filter(function (x) { return it.ficha[x[0]]; }).map(function (x) { return '<div><b>' + x[1] + '</b>' + esc(it.ficha[x[0]]) + '</div>'; }).join('') + '</div>' : '';
      var hist = conj.texto === 'historia' && it.historia;
      info.innerHTML = '<h3>' + (hist ? '💧 Gota Pixel · ' : '') + esc(it.nome) + '</h3>' + (it.categoria ? '<p class="xnote" style="margin:0 0 4px">' + esc(it.categoria) + '</p>' : '') + '<p>' + esc(hist ? it.historia : (it.legenda || '')) + '</p>' + (it.credito ? '<p class="xnote" style="font-size:12px">📷 ' + esc(it.credito) + '</p>' : '') +
        (it.nao ? '<p class="xnote">⚠️ ' + esc(it.nao) + '</p>' : '') + f +
        '<div class="xbar">' + (it.legenda || it.historia ? '<button class="xcb xw" data-i="ouvir">🔊 Ouvir</button>' : '') + (it.sabias ? '<button class="xcb xw" data-i="sab">💡 Sabias que…?</button>' : '') + (it.quiz ? '<button class="xcb" data-i="quiz">❓ Desafio</button>' : '') + '</div><p class="xsab" hidden></p>';
    }
    function say(t) {
      if (muted || !window.speechSynthesis) return; try {
        speechSynthesis.cancel(); var u = new SpeechSynthesisUtterance(t), vs = speechSynthesis.getVoices();
        u.voice = vs.filter(function (v) { return /^pt-PT/i.test(v.lang); })[0] || vs.filter(function (v) { return /^pt/i.test(v.lang); })[0] || null; u.lang = 'pt-PT'; u.rate = .95; speechSynthesis.speak(u);
      } catch (e) { }
    }
    var actx = null; function beep(f, d) { if (muted) return; try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); var o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime; o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(.05, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g); g.connect(actx.destination); o.start(t); o.stop(t + d); } catch (e) { } }
    function quiz(key) {
      var it = m.itens[key], q = it.quiz, md = document.createElement('div'); md.className = 'xmodal';
      md.innerHTML = '<div><h3>❓ ' + esc(q.p) + '</h3>' + q.o.map(function (o, i) { return '<button class="xcb xg xop" data-o="' + i + '">' + esc(o) + '</button>'; }).join('') + '<p class="xnote" data-r></p><button class="xcb xw" data-close>Fechar</button></div>';
      stage.appendChild(md); var done = false;
      md.onclick = function (e) {
        var b = e.target.closest('[data-o]'); if (e.target.closest('[data-close]')) { md.remove(); return; } if (!b || done) return; done = true;
        var ok = +b.dataset.o === q.c; b.classList.add(ok ? 'xok' : 'xno'); if (!ok) md.querySelector('[data-o="' + q.c + '"]').classList.add('xok');
        md.querySelector('[data-r]').textContent = ok ? '🎉 Muito bem!' : 'Quase! A resposta certa está a verde.'; SCORE.n++; if (ok) { SCORE.ok++; var pp = getProg(m._back || m.id); pp.d[key] = 1; setProg(m._back || m.id, pp); setTimeout(function () { var mm = MAN[m._back || m.id]; if (mm) medalCheck(mm); }, 1200); } ok ? (beep(660, .1), setTimeout(function () { beep(990, .12); }, 90)) : beep(160, .25);
      };
    }
    on(info, 'click', function (e) {
      var b = e.target.closest('[data-i]'); if (!b) return; var it = m.itens[shownKey] || {};
      if (b.dataset.i === 'ouvir') say(conj.texto === 'historia' && it.historia ? it.historia : it.nome + '. ' + it.legenda);
      if (b.dataset.i === 'sab') { var p = info.querySelector('.xsab'); p.hidden = false; p.textContent = '💡 ' + it.sabias; say(it.sabias); }
      if (b.dataset.i === 'quiz') quiz(shownKey);
    });

    /* --- jogo da reciclagem: roda o cubo até ao ecoponto certo --- */
    var G = null;
    function sepNext() {
      if (!sep) return; G = G || { r: 0, ok: 0, order: conj.objetos.slice().sort(function () { return Math.random() - .5; }), t: 0, face: -1 };
      if (G.r >= Math.min(conj.rondas || 8, G.order.length)) {
        var p = Math.round(G.ok / G.r * 100); SCORE.n = G.r; SCORE.ok = G.ok; hint.textContent = '🏁 Acertaste ' + G.ok + ' de ' + G.r + '!'; info.hidden = false;
        info.innerHTML = '<h3>Fim do jogo</h3><p>Acertaste ' + G.ok + ' de ' + G.r + ' (' + p + '%).</p><div class="xbar"><button class="xcb" data-g="again">Jogar outra vez</button></div>'; G.end = true; return;
      }
      var key = G.order[G.r]; G.key = key; G.t = 0; G.lock = false; G.block = faceNow; show(key); var it = m.itens[key];
      info.hidden = false; info.innerHTML = '<h3>' + (G.r + 1) + '. ' + esc(it.nome) + '</h3><p>' + esc(conj.instrucao || 'Roda o cubo até ao ecoponto certo.') + '</p><div class="xfaces">' +
        conj.faces.slice(0, 5).map(function (f, k) { return '<span><i style="background:' + FACE_COL[k] + '"></i>' + esc(m.itens[f].nome.split('·')[0]) + '</span>'; }).join('') + '</div>';
    }
    on(info, 'click', function (e) { if (e.target.closest('[data-g="again"]')) { G = null; sepNext(); } });
    var ring = null, chip = null;
    function sepTick(dt, face) {
      if (!G || G.end || G.lock) return;
      if (face === G.block) { G.t = 0; setRing(0); setChip(face); return; }          // primeiro tem de rodar o cubo
      if (G.block !== -9) G.block = -9;
      if (face < 0 || face > 4) { G.t = 0; G.face = face; setRing(0); setChip(face); return; }
      if (face !== G.face) { G.face = face; G.t = 0; } G.t += dt; setChip(face); setRing(Math.min(1, G.t / (conj.tempo_confirmar_s || 1.5)));
      if (G.t >= (conj.tempo_confirmar_s || 1.5)) {
        G.lock = true; var it = m.itens[G.key], right = conj.faces[face] === it.destino; G.r++; if (right) G.ok++;
        setRing(0); right ? (beep(660, .1), setTimeout(function () { beep(990, .12); }, 90)) : beep(160, .25);
        var dest = m.itens[it.destino]; info.innerHTML = '<h3>' + (right ? '🎉 Certo!' : '🙈 Ups!') + '</h3><p>' + esc(it.nome) + ' → <b>' + esc(dest.nome) + '</b>. ' + esc(it.dica || '') + '</p>';
        say((right ? 'Certo! ' : 'Ups! ') + it.nome + ' vai para o ' + dest.nome.split('·')[0] + '. ' + (it.dica || ''));
        setTimeout(function () { if (alive) sepNext(); }, 2600);
      }
    }
    function setRing(p) { if (!ring) { ring = document.createElement('div'); ring.className = 'xring'; stage.appendChild(ring); } ring.style.display = p > 0 ? '' : 'none'; ring.style.setProperty('--p', Math.round(p * 100) + '%'); }
    function setChip(face) { if (!chip) { chip = document.createElement('div'); chip.className = 'xchip'; stage.appendChild(chip); } if (face < 0 || !m.itens[conj.faces[face]]) { chip.style.display = 'none'; return; } chip.style.display = ''; chip.style.background = FACE_COL[face]; chip.textContent = m.itens[conj.faces[face]].nome.split('·')[0]; }

    /* =========== jogos da versão 2 =========== */
    function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
    function gameEnd(stars, txt, extra) {
      var p = getProg(m.id); p.j[conj.id || GM] = 1; setProg(m.id, p); SCORE = null;
      report({ th: 'Cubo Pixel · ' + m.titulo, an: conj.titulo + ' · ' + stars + '⭐', p: Math.round(stars / 3 * 100) });
      beep(660, .1); setTimeout(function () { beep(880, .1); }, 110); setTimeout(function () { beep(1175, .16); }, 230);
      info.hidden = false; info.innerHTML = '<h3>🏁 Fim do jogo!</h3><p class="xstars">' + '⭐'.repeat(stars) + '<span style="opacity:.25">' + '⭐'.repeat(3 - stars) + '</span></p><p>' + esc(txt) + '</p>' + (extra || '') +
        '<div class="xbar"><button class="xcb" data-g="again2">Jogar outra vez</button><button class="xcb xg" data-x="pack" data-id="' + esc(m._back || m.id) + '">Voltar ao pacote</button></div>';
      say('Fim do jogo! ' + txt); setTimeout(function () { medalCheck(m); }, 900);
    }
    function legendHTML(fs) { return '<div class="xfaces" style="margin-top:6px">' + fs.map(function (f) { return '<span><i style="background:' + FACE_COL[f] + '"></i>' + esc(labelOf(f)) + '</span>'; }).join('') + '</div>'; }
    function labelOf(f) { if (conj.rotulos) return conj.rotulos[f] || ''; var it = m.itens[conj.faces[f]]; return it ? it.nome.replace(/^\d+\s*·\s*/, '') : ''; }
    var HOLD = conj.tempo_confirmar_s || 1.2;

    /* --- responder com a face do cubo (quiz, detetive, verdadeiro/falso) --- */
    var Q = null;
    function validF() { return conj.validas || [0, 1, 2, 3, 4, 5]; }
    function respNext() {
      if (!Q) Q = { i: 0, ok: 0, list: shuffle(conj.perguntas.slice()).slice(0, Math.min(conj.rondas || 8, conj.perguntas.length)) };
      if (Q.i >= Q.list.length) { var r = Q.ok / Q.list.length; Q.end = true; setRing(0); return gameEnd(r >= .85 ? 3 : r >= .6 ? 2 : 1, 'Acertaste ' + Q.ok + ' de ' + Q.list.length + '.'); }
      var q = Q.list[Q.i]; Q.q = q; Q.t = 0; Q.face = -2; Q.lock = false; Q.block = faceNow; Q.wait = 1.6;
      info.hidden = false; info.innerHTML = '<p class="xnote" style="margin:0">Pergunta ' + (Q.i + 1) + ' de ' + Q.list.length + ' · certas: ' + Q.ok + '</p><h3>' + esc(q.p) + '</h3>' + (q.img ? '<img class="xqimg" src="' + esc(m._dir + q.img) + '" alt="">' : '') +
        '<p class="xnote">' + esc(conj.instrucao_curta || 'Roda o cubo até à face da resposta e segura-o.') + '</p>' + legendHTML(validF());
      hint.style.display = ''; hint.textContent = conj.rotulos ? 'Roda o cubo: verde ou vermelha?' : 'Roda o cubo até à resposta';
      say(q.p);
    }
    function respTick(dt, face) {
      if (!Q || Q.end || Q.lock) return;
      if (Q.wait > 0) { Q.wait -= Math.max(dt, 1 / 60); setRing(0); setChipTxt(face); return; }   // tempo para ler a pergunta
      if (face === Q.block && face >= 0) { Q.t = 0; setRing(0); setChipTxt(face); hint.style.display = ''; hint.textContent = 'Roda o cubo para outra face 🔄'; return; }
      if (Q.block !== -9) { Q.block = -9; }
      if (face < 0 || validF().indexOf(face) < 0) { Q.t = 0; Q.face = face; setRing(0); setChipTxt(face); return; }
      if (face !== Q.face) { Q.face = face; Q.t = 0; if (!conj.rotulos) show(conj.faces[face]); hint.style.display = 'none'; }
      Q.t += dt; setChipTxt(face); setRing(Math.min(1, Q.t / HOLD));
      if (Q.t >= HOLD) {
        Q.lock = true; var q = Q.q, right = face === q.c; Q.i++; if (right) Q.ok++; setRing(0);
        right ? (beep(660, .1), setTimeout(function () { beep(990, .12); }, 90)) : beep(160, .25);
        info.innerHTML = '<h3>' + (right ? '🎉 Certo!' : '🙈 Ups! Era «' + esc(labelOf(q.c)) + '»') + '</h3><p>' + esc(q.e || '') + '</p>';
        say((right ? 'Certo! ' : 'Ups! A resposta era ' + labelOf(q.c) + '. ') + (q.e || ''));
        setTimeout(function () { if (alive) respNext(); }, right ? 2600 : 3600);
      }
    }
    function setChipTxt(face) { if (!chip) { chip = document.createElement('div'); chip.className = 'xchip'; stage.appendChild(chip); } var l = face >= 0 ? labelOf(face) : ''; if (!l) { chip.style.display = 'none'; return; } chip.style.display = ''; chip.style.background = FACE_COL[face]; chip.textContent = l; }

    /* --- pôr a água a viajar: mostrar as fases pela ordem do ciclo --- */
    var O = null;
    function ordStart() {
      O = { path: conj.ordem.slice(), step: 0, err: 0, t: 0, face: -2, last: -1, br: -1, t0: performance.now() };
      ordInfo('Começa pela primeira fase: mostra a face onde a viagem começa!'); hint.style.display = ''; hint.textContent = 'Mostra a primeira fase';
    }
    function ordWant() { var w = O.path[O.step]; if (w === 'b') return conj.ramos; if (w === 'b2') return conj.ramos.filter(function (x) { return x !== O.br; }); return [w]; }
    function ordInfo(msg) {
      var done = O.path.slice(0, O.step).map(function (w, i) { var f = w === 'b' ? O.br : w === 'b2' ? conj.ramos.filter(function (x) { return x !== O.br; })[0] : w; return '<span><i style="background:' + FACE_COL[f] + '"></i>' + esc(labelOf(f)) + '</span>'; }).join('<span style="background:none">➜</span>');
      info.hidden = false; info.innerHTML = '<p class="xnote" style="margin:0">Volta ' + (O.step < O.path.length / 2 ? 1 : 2) + ' de 2 · passo ' + Math.min(O.step + 1, O.path.length) + ' de ' + O.path.length + ' · enganos: ' + O.err + '</p><h3>💧 ' + esc(msg) + '</h3><div class="xfaces">' + (done || '<span>A viagem ainda não começou…</span>') + '</div>' + legendHTML([0, 1, 2, 3, 4]);
    }
    function ordTick(dt, face) {
      if (!O || O.end) return;
      if (face < 0 || face > 4 || face === O.last) { O.t = 0; O.face = face; setRing(0); setChipTxt(face); return; }
      if (face !== O.face) { O.face = face; O.t = 0; show(conj.faces[face]); hint.style.display = 'none'; }
      O.t += dt; setChipTxt(face); setRing(Math.min(1, O.t / HOLD)); if (O.t < HOLD) return;
      O.t = -1.2; setRing(0);
      if (ordWant().indexOf(face) >= 0) {
        if (O.path[O.step] === 'b') O.br = face; O.last = face; O.step++; beep(660, .1); setTimeout(function () { beep(990, .12); }, 90);
        if (O.step >= O.path.length) {
          O.end = true; var s = (performance.now() - O.t0) / 1000, st = O.err <= 1 ? 3 : O.err <= 3 ? 2 : 1;
          return gameEnd(st, 'A gota deu 2 voltas ao ciclo em ' + Math.round(s) + ' segundos, com ' + O.err + ' engano' + (O.err === 1 ? '' : 's') + '. A água anda sempre a dar voltas!');
        }
        var nx = O.path[O.step]; var msg = conj.frases[face] || 'Boa! E agora?';
        if (nx === 'b2') msg = 'Agora a gota vai pelo outro caminho: ' + (O.br === 3 ? 'desta vez entra na terra!' : 'desta vez corre pelos rios!');
        ordInfo(msg); say(msg.replace(/[💧]/g, ''));
      } else {
        O.err++; beep(160, .25); var w = ordWant(), msg2 = '🙈 Ainda não! Depois de «' + labelOf(O.last >= 0 ? O.last : 0) + '» vem outra fase. Pista: ' + (conj.pistas[w[0]] || '');
        if (O.last < 0) msg2 = '🙈 A viagem começa quando o Sol aquece a água do mar…';
        ordInfo(msg2); say(msg2.replace('🙈', ''));
      }
    }

    /* --- jogos de inclinar o cubo (termómetro, labirinto, chuva) --- */
    var q0 = null, ctl = { lr: 0, ud: 0 }, keyC = { lr: 0, ud: 0 }, g2 = null, G2 = null, TV = null, cv2 = null;
    function dz(v) { var a = Math.abs(v); if (a < .08) return 0; return Math.sign(v) * Math.min(1, (a - .08) / .38); }
    function readTilt(got) {
      var lr = 0, ud = 0;
      if (got && sm.ok) {
        if (!q0) { q0 = sm.q.clone(); hint.style.display = ''; hint.textContent = 'Cubo apanhado! Inclina-o 👍'; setTimeout(function () { if (alive && hint.textContent.indexOf('apanhado') > 0) hint.style.display = 'none'; }, 1500); }
        var dq = sm.q.clone().multiply(q0.clone().invert()); if (dq.w < 0) { dq.x = -dq.x; dq.y = -dq.y; dq.z = -dq.z; dq.w = -dq.w; }
        var pitch = 2 * dq.x, yaw = 2 * dq.y, roll = 2 * dq.z; if (stage.classList.contains('xmir')) { yaw = -yaw; roll = -roll; }
        lr = dz(Math.abs(roll) > Math.abs(yaw) ? -roll : yaw); ud = dz(-pitch);
      }
      if (keyC.lr) lr = keyC.lr; if (keyC.ud) ud = keyC.ud;
      ctl.lr += (lr - ctl.lr) * .35; ctl.ud += (ud - ctl.ud) * .35;
    }
    function tiltSetup() {
      cv2 = document.createElement('canvas'); cv2.className = 'xg2'; cv2.width = 640; cv2.height = 480; stage.appendChild(cv2); g2 = cv2.getContext('2d');
      var tb = document.createElement('div'); tb.className = 'xtb'; tb.innerHTML = '<button class="xcb xg" data-k="lr:-1">◀</button><button class="xcb xg" data-k="ud:1">▲</button><button class="xcb xg" data-k="ud:-1">▼</button><button class="xcb xg" data-k="lr:1">▶</button><button class="xcb xw" data-v="centrar" style="font-size:16px">🎯 Centrar o cubo</button>';
      stage.parentNode.insertBefore(tb, stage.nextSibling);
      tb.querySelectorAll('[data-k]').forEach(function (b) { var k = b.dataset.k.split(':'); var dn = function (e) { e.preventDefault(); keyC[k[0]] = +k[1]; }, up = function () { keyC[k[0]] = 0; }; b.onpointerdown = dn; b.onpointerup = b.onpointerleave = b.onpointercancel = up; });
      tb.querySelector('[data-v="centrar"]').onclick = function () { q0 = null; hint.style.display = ''; hint.textContent = 'Segura o cubo direito à frente da câmara…'; };
      on(window, 'keydown', function (e) { var k = { ArrowLeft: ['lr', -1], ArrowRight: ['lr', 1], ArrowUp: ['ud', 1], ArrowDown: ['ud', -1] }[e.key]; if (k) { e.preventDefault(); keyC[k[0]] = k[1]; } });
      on(window, 'keyup', function (e) { if (/Arrow(Left|Right)/.test(e.key)) keyC.lr = 0; if (/Arrow(Up|Down)/.test(e.key)) keyC.ud = 0; });
      TV = ({ termometro: termo, labirinto: labir, chuva: chuva })[GM]();
      info.hidden = false; info.innerHTML = '<h3>' + esc(conj.titulo) + '</h3><p>' + esc(conj.instrucao || '') + '</p><p class="xnote">Sem cubo? Usa as setas ◀ ▲ ▼ ▶ (no ecrã ou no teclado).</p>';
    }
    function tiltTick(dt, got) {
      readTilt(got); if (!TV) return; var g = g2, W = 640, H = 480; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H);
      TV.step(dt); TV.draw(g, W, H);
      // indicador de inclinação (canto)
      var ix = 46; g.fillStyle = '#17323fcc'; g.beginPath(); g.arc(ix, H - 46, 34, 0, 7); g.fill(); g.strokeStyle = '#ffffff55'; g.lineWidth = 2; g.beginPath(); g.arc(ix, H - 46, 24, 0, 7); g.stroke();
      g.fillStyle = sm.ok || noCam ? '#ffd23f' : '#e0533d'; g.beginPath(); g.arc(ix + ctl.lr * 24, H - 46 - ctl.ud * 24, 8, 0, 7); g.fill();
      g.fillStyle = '#fff'; g.font = '800 11px Nunito,sans-serif'; g.textAlign = 'center'; g.fillText(sm.ok || noCam ? 'cubo ✔' : 'sem cubo', ix, H - 4);
    }
    function panel(g, W, H, a) { g.fillStyle = 'rgba(11,22,32,' + (a || .82) + ')'; g.fillRect(0, 0, W, H); }
    function txt(g, t, x, y, sz, col, al) { g.font = '800 ' + sz + 'px Nunito,sans-serif'; g.textAlign = al || 'center'; g.lineWidth = 4; g.strokeStyle = '#0b1620'; g.strokeText(t, x, y); g.fillStyle = col || '#fff'; g.fillText(t, x, y); }

    /* termómetro mágico: inclina para cima → aquece; para baixo → arrefece */
    function termo() {
      var T = 20, mi = 0, hold = 0, t0 = performance.now(), bub = [], vap = [], done = false;
      var MIS = conj.missoes;
      function state() { return T <= 0 ? 'solido' : T >= 100 ? 'gasoso' : 'liquido'; }
      function ok() { var c = MIS[mi].alvo; return c === 'solido' ? T <= 0 : c === 'gasoso' ? T >= 100 : (T > 4 && T < 96); }
      function nextMsg() { info.hidden = false; info.innerHTML = '<p class="xnote" style="margin:0">Missão ' + (mi + 1) + ' de ' + MIS.length + '</p><h3>🌡️ ' + esc(MIS[mi].p) + '</h3><p class="xnote">Inclina o cubo para cima para aquecer e para baixo para arrefecer.</p>'; say(MIS[mi].p); }
      nextMsg();
      return {
        step: function (dt) {
          if (done) return; T = Math.max(-20, Math.min(120, T + ctl.ud * 55 * dt));
          if (ok()) { hold += dt; if (hold > 1.4) { hold = 0; beep(660, .1); setTimeout(function () { beep(990, .12); }, 90); info.innerHTML = '<h3>🎉 ' + esc(MIS[mi].e) + '</h3>'; say(MIS[mi].e); mi++; if (mi >= MIS.length) { done = true; var s = (performance.now() - t0) / 1000; setTimeout(function () { gameEnd(s < 60 ? 3 : s < 100 ? 2 : 1, 'Fizeste as ' + MIS.length + ' missões em ' + Math.round(s) + ' segundos. A água gela a 0 °C e ferve a 100 °C!'); }, 2500); } else setTimeout(function () { if (alive && !done) nextMsg(); }, 2600); } } else hold = 0;
          if (T > 85) for (var i = 0; i < 2; i++) if (Math.random() < (T - 85) / 30) bub.push({ x: 230 + Math.random() * 160, y: 400, v: 60 + Math.random() * 80 });
          bub.forEach(function (b) { b.y -= b.v * dt; }); bub = bub.filter(function (b) { return b.y > 210; });
          if (T >= 100 && Math.random() < .5) vap.push({ x: 250 + Math.random() * 140, y: 200, a: 1, r: 10 + Math.random() * 10 });
          vap.forEach(function (v) { v.y -= 50 * dt; v.r += 14 * dt; v.a -= .45 * dt; v.x += Math.sin(v.y / 20) * .6; }); vap = vap.filter(function (v) { return v.a > 0; });
        },
        draw: function (g, W, H) {
          panel(g, W, H, .78); var st = state();
          // copo
          g.fillStyle = '#ffffff22'; g.strokeStyle = '#e6f6ff'; g.lineWidth = 5; g.beginPath(); g.moveTo(210, 170); g.lineTo(228, 420); g.lineTo(392, 420); g.lineTo(410, 170); g.stroke();
          var lvl = 215;
          if (st === 'solido') { g.fillStyle = '#cdefff'; g.fillRect(224, lvl, 172, 420 - lvl); for (var k = 0; k < 6; k++) { g.fillStyle = '#ffffffcc'; g.fillRect(236 + (k % 3) * 52, 240 + Math.floor(k / 3) * 70, 38, 38); g.strokeStyle = '#9bd7f5'; g.lineWidth = 2; g.strokeRect(236 + (k % 3) * 52, 240 + Math.floor(k / 3) * 70, 38, 38); } }
          else { g.fillStyle = '#3fa7ffcc'; g.beginPath(); g.moveTo(222, lvl + 6); for (var x = 222; x <= 398; x += 8) g.lineTo(x, lvl + 4 + Math.sin(x / 14 + performance.now() / 300) * (st === 'gasoso' || T > 85 ? 5 : 2)); g.lineTo(392, 420); g.lineTo(228, 420); g.closePath(); g.fill();
            bub.forEach(function (b) { g.strokeStyle = '#ffffffcc'; g.lineWidth = 2; g.beginPath(); g.arc(b.x, b.y, 5, 0, 7); g.stroke(); }); }
          vap.forEach(function (v) { g.fillStyle = 'rgba(255,255,255,' + Math.max(0, v.a * .55) + ')'; g.beginPath(); g.arc(v.x, v.y, v.r, 0, 7); g.fill(); });
          // termómetro
          var tx = 520, ty0 = 90, ty1 = 400, f = (T + 20) / 140; g.fillStyle = '#fff'; g.beginPath(); g.roundRect ? g.roundRect(tx - 14, ty0 - 10, 28, ty1 - ty0 + 20, 14) : g.rect(tx - 14, ty0 - 10, 28, ty1 - ty0 + 20); g.fill();
          g.beginPath(); g.arc(tx, ty1 + 22, 24, 0, 7); g.fill(); g.fillStyle = '#e0533d'; g.beginPath(); g.arc(tx, ty1 + 22, 17, 0, 7); g.fill(); g.fillRect(tx - 6, ty1 - f * (ty1 - ty0), 12, f * (ty1 - ty0) + 10);
          [[0, '0 °C gela'], [100, '100 °C ferve']].forEach(function (z) { var y = ty1 - (z[0] + 20) / 140 * (ty1 - ty0); g.fillStyle = '#17323f'; g.fillRect(tx - 14, y - 1, 28, 3); txt(g, z[1], tx - 22, y + 5, 14, '#fff', 'right'); });
          txt(g, Math.round(T) + ' °C', tx, 66, 26, '#ffd23f');
          txt(g, st === 'solido' ? 'SÓLIDO · gelo' : st === 'gasoso' ? 'GASOSO · vapor' : 'LÍQUIDO · água', 310, 120, 30, st === 'solido' ? '#cdefff' : st === 'gasoso' ? '#ffffff' : '#7fd0ff');
          txt(g, '▲ inclina para cima = aquecer · ▼ para baixo = arrefecer', 320, 466, 15, '#cfe0e6');
          if (hold > 0) { g.strokeStyle = '#ffd23f'; g.lineWidth = 8; g.beginPath(); g.arc(310, 300, 60, -Math.PI / 2, -Math.PI / 2 + hold / 1.4 * Math.PI * 2); g.stroke(); }
        }
      };
    }
    /* labirinto da gota: inclina o cubo e leva a gota da montanha até ao mar */
    function labir() {
      var LV = conj.niveis, li = 0, map, cs = 40, ball, sea = [], amigas, got = 0, t0 = performance.now(), lt0, done = false, msg = 0;
      function load() { map = LV[li].mapa.map(function (r) { return r.split(''); }); amigas = []; sea = [];
        map.forEach(function (r, y) { r.forEach(function (c, x) { if (c === 'M') ball = { x: x * cs + cs / 2, y: y * cs + cs / 2, vx: 0, vy: 0 }; if (c === 'g') amigas.push({ x: x * cs + cs / 2, y: y * cs + cs / 2, ok: false }); }); });
        lt0 = performance.now(); info.hidden = false; info.innerHTML = '<p class="xnote" style="margin:0">Nível ' + (li + 1) + ' de ' + LV.length + '</p><h3>🌀 ' + esc(LV[li].t) + '</h3><p class="xnote">Inclina o cubo para a gota rolar pelo rio. Apanha as gotas amigas 💧 pelo caminho!</p>'; say(LV[li].t); }
      function wall(x, y) { var cx = Math.floor(x / cs), cy = Math.floor(y / cs); if (cy < 0 || cy >= map.length || cx < 0 || cx >= map[0].length) return true; return map[cy][cx] === '#'; }
      function hit(x, y) { var r = 11; return wall(x - r, y - r) || wall(x + r, y - r) || wall(x - r, y + r) || wall(x + r, y + r); }
      load();
      return {
        step: function (dt) {
          if (done) return; var a = 720; ball.vx += ctl.lr * a * dt; ball.vy -= ctl.ud * a * dt; var fr = Math.pow(.2, dt); ball.vx *= fr; ball.vy *= fr;
          var sp = Math.hypot(ball.vx, ball.vy); if (sp > 240) { ball.vx *= 240 / sp; ball.vy *= 240 / sp; }
          var n = 3; for (var i = 0; i < n; i++) { var nx = ball.x + ball.vx * dt / n; if (hit(nx, ball.y)) ball.vx *= -.3; else ball.x = nx; var ny = ball.y + ball.vy * dt / n; if (hit(ball.x, ny)) ball.vy *= -.3; else ball.y = ny; }
          amigas.forEach(function (a2) { if (!a2.ok && Math.hypot(a2.x - ball.x, a2.y - ball.y) < 22) { a2.ok = true; got++; beep(880, .08); } });
          var c = map[Math.floor(ball.y / cs)] && map[Math.floor(ball.y / cs)][Math.floor(ball.x / cs)];
          if (c === 'S') { beep(660, .1); setTimeout(function () { beep(990, .14); }, 100); li++; if (li >= LV.length) { done = true; var s = (performance.now() - t0) / 1000, tot = LV.reduce(function (a3, l) { return a3 + l.mapa.join('').split('g').length - 1; }, 0);
              var st = (s < 90 ? 2 : 1) + (got >= tot ? 1 : 0); gameEnd(Math.min(3, st), 'A gota chegou ao mar em ' + Math.round(s) + ' segundos e apanhou ' + got + ' de ' + tot + ' gotas amigas. É o escoamento: os rios levam a água até ao mar!'); }
            else { info.innerHTML = '<h3>🌊 Chegaste ao mar!</h3><p>Agora um rio mais difícil…</p>'; setTimeout(function () { if (alive) load(); }, 1600); done = true; setTimeout(function () { done = false; }, 1600); } }
        },
        draw: function (g, W, H) {
          panel(g, W, H, .55); var t = performance.now() / 1000;
          map.forEach(function (r, y) { r.forEach(function (c, x) { var X = x * cs, Y = y * cs;
            if (c === '#') { g.fillStyle = (x + y) % 2 ? '#5fae4b' : '#58a645'; g.fillRect(X, Y, cs, cs); }
            else if (c === 'S') { g.fillStyle = '#1f78c8'; g.fillRect(X, Y, cs, cs); g.fillStyle = '#ffffff66'; g.fillRect(X + ((t * 20 + y * 7) % cs), Y + 14, 12, 3); }
            else { g.fillStyle = '#7cc8ff'; g.fillRect(X, Y, cs, cs); }
            if (c === 'M') { g.fillStyle = '#8d84a6'; g.beginPath(); g.moveTo(X + 2, Y + cs - 2); g.lineTo(X + cs / 2, Y + 4); g.lineTo(X + cs - 2, Y + cs - 2); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(X + cs / 2 - 7, Y + 14); g.lineTo(X + cs / 2, Y + 4); g.lineTo(X + cs / 2 + 7, Y + 14); g.fill(); } }); });
          amigas.forEach(function (a2) { if (a2.ok) return; g.fillStyle = '#e6f6ff'; g.beginPath(); g.moveTo(a2.x, a2.y - 9); g.quadraticCurveTo(a2.x + 8, a2.y + 2, a2.x, a2.y + 7); g.quadraticCurveTo(a2.x - 8, a2.y + 2, a2.x, a2.y - 9); g.fill(); });
          var bx = ball.x, by = ball.y; g.fillStyle = '#2f8fd6'; g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.moveTo(bx, by - 15); g.quadraticCurveTo(bx + 13, by + 2, bx, by + 11); g.quadraticCurveTo(bx - 13, by + 2, bx, by - 15); g.fill(); g.stroke();
          g.fillStyle = '#fff'; g.fillRect(bx - 5, by - 2, 3, 4); g.fillRect(bx + 2, by - 2, 3, 4);
          txt(g, 'MAR', (map[0].length - 1.5) * cs, (map.length - 1.6) * cs, 14, '#fff');
        }
      };
    }
    /* apanha a chuva: inclina o cubo para mexer o balde */
    function chuva() {
      var D = [], tt = 0, dur = conj.duracao_s || 40, score = 0, cnt = { agua: 0, neve: 0, granizo: 0 }, bx = 320, cl = 320, done = false, sp = 0, spl = [];
      info.hidden = false; info.innerHTML = '<h3>🌧️ ' + esc(conj.titulo) + '</h3><p>Inclina o cubo para a esquerda e para a direita e apanha a precipitação no balde: 💧 chuva = 1, ❄️ neve = 2, 🧊 granizo = 3.</p>';
      return {
        step: function (dt) {
          if (done) return; tt += dt; cl = 320 + Math.sin(tt * .7) * 230 + Math.sin(tt * 1.9) * 40; bx += ((320 + ctl.lr * 270) - bx) * Math.min(1, dt * 8);
          sp -= dt; if (sp <= 0) { sp = .38 + Math.random() * .35; var r = Math.random(), k = r < .62 ? 'agua' : r < .85 ? 'neve' : 'granizo'; D.push({ k: k, x: cl + (Math.random() - .5) * 130, y: 110, v: k === 'agua' ? 170 : k === 'neve' ? 95 : 250, ph: Math.random() * 6 }); }
          D.forEach(function (d) { d.y += d.v * dt; if (d.k === 'neve') d.x += Math.sin(tt * 2 + d.ph) * 30 * dt;
            if (!d.c && d.y > 400 && d.y < 420 && Math.abs(d.x - bx) < 52) { d.c = true; var v = d.k === 'agua' ? 1 : d.k === 'neve' ? 2 : 3; score += v; cnt[d.k]++; beep(500 + v * 180, .06); }
            if (!d.c && d.y > 460) { d.c = true; spl.push({ x: d.x, t: .4 }); } });
          D = D.filter(function (d) { return !d.c; }); spl.forEach(function (s) { s.t -= dt; }); spl = spl.filter(function (s) { return s.t > 0; });
          if (tt >= dur) { done = true; gameEnd(score >= 34 ? 3 : score >= 20 ? 2 : 1, 'Apanhaste ' + score + ' pontos: ' + cnt.agua + ' gotas de chuva, ' + cnt.neve + ' flocos de neve e ' + cnt.granizo + ' pedras de granizo. Chuva, neve e granizo são formas de precipitação!'); }
        },
        draw: function (g, W, H) {
          panel(g, W, H, .6); g.fillStyle = '#b9c7d6'; [[-50, 0, 46], [0, -22, 56], [52, -4, 44], [96, 6, 34], [-90, 8, 32]].forEach(function (c) { g.beginPath(); g.arc(cl + c[0], 80 + c[1], c[2], 0, 7); g.fill(); });
          D.forEach(function (d) {
            if (d.k === 'agua') { g.fillStyle = '#3fa7ff'; g.beginPath(); g.moveTo(d.x, d.y - 10); g.quadraticCurveTo(d.x + 7, d.y + 2, d.x, d.y + 6); g.quadraticCurveTo(d.x - 7, d.y + 2, d.x, d.y - 10); g.fill(); }
            else if (d.k === 'neve') { g.strokeStyle = '#fff'; g.lineWidth = 2; for (var a = 0; a < 3; a++) { var an = a * Math.PI / 3 + d.y / 40; g.beginPath(); g.moveTo(d.x - Math.cos(an) * 8, d.y - Math.sin(an) * 8); g.lineTo(d.x + Math.cos(an) * 8, d.y + Math.sin(an) * 8); g.stroke(); } }
            else { g.fillStyle = '#e6f6ff'; g.strokeStyle = '#9bd7f5'; g.lineWidth = 2; g.beginPath(); g.arc(d.x, d.y, 7, 0, 7); g.fill(); g.stroke(); } });
          spl.forEach(function (s) { g.strokeStyle = 'rgba(127,200,255,' + s.t * 2 + ')'; g.lineWidth = 2; g.beginPath(); g.arc(s.x, 462, (1 - s.t / .4) * 16 + 3, Math.PI, 0); g.stroke(); });
          g.fillStyle = '#5fae4b'; g.fillRect(0, 462, W, 18);
          g.fillStyle = '#e8792b'; g.strokeStyle = '#17323f'; g.lineWidth = 3; g.beginPath(); g.moveTo(bx - 52, 405); g.lineTo(bx + 52, 405); g.lineTo(bx + 40, 458); g.lineTo(bx - 40, 458); g.closePath(); g.fill(); g.stroke();
          g.strokeStyle = '#17323f'; g.beginPath(); g.arc(bx, 405, 46, Math.PI, 0); g.stroke();
          txt(g, '⭐ ' + score, 18, 36, 26, '#ffd23f', 'left'); txt(g, '⏱ ' + Math.max(0, Math.ceil(dur - tt)) + ' s', W - 18, 36, 22, '#fff', 'right');
        }
      };
    }

    /* --- câmara --- */
    function startCam() {
      if (OPTS.fake) { src = OPTS.fake; src.className = 'xfk'; stage.insertBefore(src, stage.firstChild); hint.textContent = 'Mostra o cubo à câmara 📦'; return Promise.resolve(); }
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return Promise.reject(new Error('sem câmara'));
      return navigator.mediaDevices.getUserMedia({ video: { facingMode: facing, width: { ideal: 640 }, height: { ideal: 480 } }, audio: false }).then(function (s) {
        if (!alive) { s.getTracks().forEach(function (t) { t.stop(); }); return; }
        stream = s; video = document.createElement('video'); video.setAttribute('playsinline', ''); video.muted = true; video.srcObject = s; stage.insertBefore(video, stage.firstChild);
        var st = s.getVideoTracks()[0].getSettings ? s.getVideoTracks()[0].getSettings() : {}; stage.classList.toggle('xmir', st.facingMode === 'user' || (!st.facingMode && facing === 'user'));
        src = video; return video.play().then(function () { hint.textContent = 'Mostra o cubo à câmara 📦'; });
      });
    }
    function stopCam() { if (OPTS.fake && src === OPTS.fake) OPTS.fake.style.display = 'none'; if (stream) stream.getTracks().forEach(function (t) { t.stop(); }); stream = null; if (video) video.remove(); video = null; src = null; }
    function goNoCam() {
      noCam = true; stopCam(); stage.classList.remove('xmir'); stage.style.background = 'radial-gradient(circle at 50% 40%,#2f5870,#0b1620)'; hint.textContent = 'Arrasta o cubo com o dedo para o rodar';
      if (!virtCube) {
        virtCube = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), [1, 3, 4, 5, 0, 2].map(function (i) { var t = new THREE.CanvasTexture(faceCanvas(i, 256)); t.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshStandardMaterial({ map: t }); }));
        virtCube.matrixAutoUpdate = true;
      }
      scene.add(virtCube); virtCube.position.set(0, -.55, -4.6); virtCube.rotation.set(.35, -.5, 0);
    }
    /* box: ordem dos materiais do three = +x,-x,+y,-y,+z,-z = faces 1(R),3(L),4(T),5(D),0(F),2(B); as texturas de T e D precisam de rodar */
    var drag = null;
    on(stage, 'pointerdown', function (e) { if (!noCam || e.target.closest('.xmodal')) return; drag = { x: e.clientX, y: e.clientY }; stage.setPointerCapture && stage.setPointerCapture(e.pointerId); });
    on(stage, 'pointermove', function (e) { if (!drag || !virtCube) return; var dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag = { x: e.clientX, y: e.clientY }; var q = new THREE.Quaternion().setFromEuler(new THREE.Euler(dy * .01, dx * .01, 0)); virtCube.quaternion.premultiply(q); });
    on(window, 'pointerup', function () { drag = null; });

    /* --- botões --- */
    var bar = ROOT.querySelector('.xbar');
    on(bar, 'click', function (e) {
      var b = e.target.closest('[data-v]'); if (!b) return; var v = b.dataset.v;
      if (v === 'modo') { mode = mode === 'faces' ? 'segurar' : 'faces'; b.textContent = mode === 'faces' ? '✋ Segurar' : '🎲 Faces'; if (shown) { (mode === 'segurar' ? anchor : float).add(shown); shown.position.set(0, 0, 0); shown.rotation.set(0, 0, 0); } hint.textContent = mode === 'segurar' ? 'Roda o cubo para veres de todos os lados' : 'Roda o cubo: cada face mostra outra coisa'; }
      if (v === 'cam') { if (noCam) { noCam = false; stage.style.background = ''; if (virtCube) scene.remove(virtCube); } facing = facing === 'environment' ? 'user' : 'environment'; stopCam(); startCam().catch(function () { goNoCam(); }); }
      if (v === 'nocam') goNoCam();
      if (v === 'prep') { b.disabled = true; b.textContent = '⬇️ A preparar…'; Promise.all(Object.keys(m.itens).map(function (k) { return build(k).catch(function () { }); })).then(function () { b.textContent = '✅ Pacote pronto'; }); }
    });

    /* --- ciclo: deteção + desenho --- */
    var S3 = new THREE.Matrix4().makeScale(1, 1, -1), Mk = new THREE.Matrix4(), C = new THREE.Matrix4(), tmpP = new THREE.Vector3(), tmpQ = new THREE.Quaternion(), tmpS = new THREE.Vector3();
    var faceV = FACES.map(function (f) { return new THREE.Vector3().fromArray(f.n); }), FI = faceMats(THREE);
    function detect() {
      var vw = src.videoWidth || src.width, vh = src.videoHeight || src.height; if (!vw || !vh) return null;
      // recorte com a mesma proporção 4:3 do palco (object-fit: cover)
      var sw = vw, sh = vw * 3 / 4; if (sh > vh) { sh = vh; sw = vh * 4 / 3; }
      dg.drawImage(src, (vw - sw) / 2, (vh - sh) / 2, sw, sh, 0, 0, DW, DH);
      var mk = det.detect(dg.getImageData(0, 0, DW, DH)), k0 = 1;
      // há candidatos mas nenhum se leu: o cubo está longe ou inclinado → tenta com mais resolução
      if (!mk.length && det.candidates.length) { hg.drawImage(src, (vw - sw) / 2, (vh - sh) / 2, sw, sh, 0, 0, HW, HH); mk = det.detect(hg.getImageData(0, 0, HW, HH)); k0 = DW / HW; }
      if (!mk.length) return null;
      if (k0 !== 1) mk.forEach(function (k) { k.corners.forEach(function (c) { c.x *= k0; c.y *= k0; }); });
      var best = null, ba = 0;
      mk.forEach(function (k) { if (k.id > 5) return; var c = k.corners, a = Math.abs((c[2].x - c[0].x) * (c[3].y - c[1].y) - (c[3].x - c[1].x) * (c[2].y - c[0].y)); if (a > ba) { ba = a; best = k; } });
      if (!best || ba < 120) return null;
      var pts = best.corners.map(function (c) { return { x: c.x - DW / 2, y: DH / 2 - c.y }; });
      var pose = posit.pose(pts), R = pose.bestRotation, t = pose.bestTranslation;
      Mk.set(R[0][0], R[0][1], R[0][2], t[0], R[1][0], R[1][1], R[1][2], t[1], R[2][0], R[2][1], R[2][2], t[2], 0, 0, 0, 1);
      Mk.premultiply(S3).multiply(S3);                       // referencial do POSIT (z para a frente) → three (z para trás)
      return C.copy(Mk).multiply(FI[best.id]);               // marcador → centro do cubo
    }
    function visibleFace(mat) {
      var q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(); mat.decompose(p, q, s); var toCam = p.clone().negate().normalize(), bi = -1, bd = -2;
      faceV.forEach(function (n, i) { var d = n.clone().applyQuaternion(q).dot(toCam); if (d > bd) { bd = d; bi = i; } }); return bi;
    }
    var last = 0;
    function frame(ts) {
      if (!alive) return; requestAnimationFrame(frame); var dt = Math.min(.05, (ts - last) / 1000 || 0); last = ts;
      var got = null;
      if (noCam && virtCube) { virtCube.updateMatrix(); got = virtCube.matrix; }
      else if (src) { try { got = detect(); } catch (e) { got = null; } }
      if (got) {
        got.decompose(tmpP, tmpQ, tmpS);
        if (!sm.ok) { sm.p.copy(tmpP); sm.q.copy(tmpQ); sm.ok = true; } else { sm.p.lerp(tmpP, .55); sm.q.slerp(tmpQ, .55); }
        lostT = 0; seen = true; var f = visibleFace(got); if (f === faceCand) faceCnt++; else { faceCand = f; faceCnt = 0; }
        if (faceCnt >= (noCam ? 0 : 4) && f !== faceNow) { faceNow = f; if (!game && mode === 'faces') show(conj.faces[f]); }
        if (mode === 'segurar' && !shown && !game) show(conj.faces[faceNow < 0 ? 0 : faceNow]);
        if (hint.textContent.indexOf('Mostra') === 0 && !resp) hint.style.display = 'none';
      } else { lostT += dt; if (lostT > .4) { sm.ok = false; if (!noCam) { hint.style.display = ''; hint.textContent = 'Mostra o cubo à câmara 📦'; } } }
      if (sep) sepTick(got ? dt : 0, got ? faceNow : -1);
      if (resp) respTick(got ? dt : 0, got ? faceNow : -1);
      if (ord) ordTick(got ? dt : 0, got ? faceNow : -1);
      if (tilt) tiltTick(dt, got);
      var vis = sm.ok && !tilt; anchor.visible = float.visible = vis; if (tilt && virtCube) virtCube.visible = true;
      if (vis) {
        anchor.matrix.compose(sm.p, sm.q, new THREE.Vector3(1, 1, 1));
        var cs = 1; float.position.copy(sm.p).add(new THREE.Vector3(0, .62 * cs, 0)); var desenho = ['desenho', 'foto'].indexOf((m.itens[shownKey] || {}).tipo) >= 0; float.rotation.set(.12, desenho ? Math.sin(ts / 1400) * .5 : (ts / 1000) * .6, 0);
        if (mode === 'segurar' && shown) { shown.position.set(0, -(shown.userData.h || 1) * .7, 0); }
      }
      if (shown) { var big = mode === 'segurar' ? 1.4 : 1; if (pop < 1) { pop = Math.min(1, pop + dt * 4); shown.scale.setScalar((.5 + .5 * pop) * big); } else shown.scale.setScalar(big); if (shown.userData.spin && mode === 'segurar') shown.userData.spin.rotation.y += dt * .5; }
      mixers.forEach(function (mx) { mx.update(dt); });
      renderer.render(scene, cam);
    }
    hint.textContent = 'A ligar a câmara… (aceita o pedido de acesso)';
    startCam().catch(function () { goNoCam(); hint.textContent = 'Sem câmara: arrasta o cubo com o dedo'; });
    if (sep) sepNext(); else if (resp) respNext(); else if (ord) ordStart(); else if (tilt) tiltSetup(); else show(conj.faces[0]);
    on(info, 'click', function (e) { if (e.target.closest('[data-g="again2"]')) { if (alive) startAR(m, conj); } });
    requestAnimationFrame(frame);
    return {
      stop: function () { alive = false; stopCam(); Lst.forEach(function (x) { x[0].removeEventListener(x[1], x[2], x[3]); }); Object.keys(cache).forEach(function (k) { cache[k].then(function (o) { if (o.userData.anim) clearInterval(o.userData.anim); }); }); try { renderer.dispose(); } catch (e) { } if (window.speechSynthesis) speechSynthesis.cancel(); },
      _test: { get face() { return faceNow; }, get pose() { return sm; }, detect: function () { return detect(); }, get shown() { return shownKey; }, cam: cam, THREE: THREE, get G() { return G; }, get Q() { return Q; }, get O() { return O; }, get ctl() { return ctl; }, keyC: keyC, get virt() { return virtCube; }, goNoCam: function () { goNoCam(); } }
    };
  }

  /* ---------- montar / desmontar ---------- */
  function onClick(e) {
    var b = e.target.closest('[data-x],[data-p]'); if (!b || !ROOT || !ROOT.contains(b)) return;
    if (b.dataset.p) return pack(b.dataset.p);
    var x = b.dataset.x;
    if (x === 'exit') { var f = OPTS.onExit; unmount(); if (f) f(); }
    else if (x === 'menu') menu();
    else if (x === 'pack') pack(b.dataset.id);
    else if (x === 'mute') { muted = !muted; try { localStorage.setItem('cpx_mudo', muted ? '1' : ''); } catch (er) { } b.textContent = muted ? '🔇 Som' : '🔊 Som'; }
  }
  function mount(el, opts) { unmount(); addCss(); OPTS = opts || {}; BASE = OPTS.base || DEF_BASE; ROOT = el; ROOT.classList.add('cpx'); ROOT.addEventListener('click', onClick); menu(); }
  function unmount() { stopAR(); if (ROOT) { ROOT.removeEventListener('click', onClick); ROOT.innerHTML = ''; ROOT.classList.remove('cpx'); } ROOT = null; }
  window.CuboPixel = { ver: VER, mount: mount, unmount: unmount, faceCanvas: faceCanvas, get cur() { return CUR; } };
})();
