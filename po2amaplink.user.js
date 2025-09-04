// ==UserScript==
// @id             CopyPortal2AMap
// @name           Copy Portal to AMap
// @match          *://intel.ingress.com/*
// @match          *://intel-x.ingress.com/*
// @match          *://*.ingress.com/mission/*
// @grant          none
// ==/UserScript==

 
function wrapper(plugin_info) {
  if (typeof window.plugin !== 'function') window.plugin = function() {};
  window.plugin.po2AMap = function() {};
 

  var WGS84transformer = window.plugin.po2AMap.WGS84transformer = function() {};
  // Krasovsky 1940
  // a = 6378245.0, 1/f = 298.3
  // b = a * (1 - f)
  // ee = (a^2 - b^2) / a^2;
  WGS84transformer.prototype.a = 6378245.0;
  WGS84transformer.prototype.ee = 0.00669342162296594323;
  WGS84transformer.prototype.transform = function(wgLat, wgLng) {
    if(this.isOutOfChina(wgLat, wgLng))
      return {lat: wgLat, lng: wgLng};
    dLat = this.transformLat(wgLng - 105.0, wgLat - 35.0);
    dLng = this.transformLng(wgLng - 105.0, wgLat - 35.0);
    radLat = wgLat / 180.0 * Math.PI;
    magic = Math.sin(radLat);
    magic = 1 - this.ee * magic * magic;
    sqrtMagic = Math.sqrt(magic);
    dLat = (dLat * 180.0) / ((this.a * (1 - this.ee)) / (magic * sqrtMagic) * Math.PI);
    dLng = (dLng * 180.0) / (this.a / sqrtMagic * Math.cos(radLat) * Math.PI);
    mgLat = wgLat + dLat;
    mgLng = wgLng + dLng;
    return {lat: mgLat, lng: mgLng};
  };

  WGS84transformer.prototype.isOutOfChina = function(lat, lng) {
    if(lng < 72.004 || lng > 137.8347) return true;
    if(lat < 0.8293 || lat > 55.8271) return true;
    return false;
  };

  WGS84transformer.prototype.transformLat = function(x, y) {
    var ret = -100.0 + 2.0 * x + 3.0 * y + 0.2 * y * y + 0.1 * x * y + 0.2 * Math.sqrt(Math.abs(x));
    ret += (20.0 * Math.sin(6.0 * x * Math.PI) + 20.0 * Math.sin(2.0 * x * Math.PI)) * 2.0 / 3.0;
    ret += (20.0 * Math.sin(y * Math.PI) + 40.0 * Math.sin(y / 3.0 * Math.PI)) * 2.0 / 3.0;
    ret += (160.0 * Math.sin(y / 12.0 * Math.PI) + 320 * Math.sin(y * Math.PI / 30.0)) * 2.0 / 3.0;
    return ret;
  };

  WGS84transformer.prototype.transformLng = function(x, y) {
    var ret = 300.0 + x + 2.0 * y + 0.1 * x * x + 0.1 * x * y + 0.1 * Math.sqrt(Math.abs(x));
    ret += (20.0 * Math.sin(6.0 * x * Math.PI) + 20.0 * Math.sin(2.0 * x * Math.PI)) * 2.0 / 3.0;
    ret += (20.0 * Math.sin(x * Math.PI) + 40.0 * Math.sin(x / 3.0 * Math.PI)) * 2.0 / 3.0;
    ret += (150.0 * Math.sin(x / 12.0 * Math.PI) + 300.0 * Math.sin(x / 30.0 * Math.PI)) * 2.0 / 3.0;
    return ret;
  };
  /////////// end WGS84 to GCJ-02 transformer /////////
  var WGS84toGCJ02 = new WGS84transformer();

   function setup() {
     $(document).on("click", '.title', function() {
        console.log('aaa')
        var portalGuid = window.selectedPortal;
        var portalObj = portalGuid && window.portals && window.portals[portalGuid];
        var lat, lng;
        if (portalObj && portalObj._latlng) {
            lat = portalObj._latlng.lat;
            lng = portalObj._latlng.lng;
        } else if (portalObj && portalObj.options && portalObj.options.latLng) {
            lat = portalObj.options.latLng.lat;
            lng = portalObj.options.latLng.lng;
        }
        var newPos = WGS84toGCJ02.transform(lat,lng);
        console.log(newPos)
        var name = '';
        if (portalObj && portalObj.options && portalObj.options.data && portalObj.options.data.title) {
            name = portalObj.options.data.title;
        } else if (portalObj && portalObj.options && portalObj.options.data && portalObj.options.data.name) {
            name = portalObj.options.data.name;
        } else if (portalObj && portalObj.options && portalObj.options.data && portalObj.options.data.portalTitle) {
            name = portalObj.options.data.portalTitle;
        }
        var amapUrl = `https://uri.amap.com/marker?position=${newPos.lng},${newPos.lat}&name=${name}&coordinate=gaode&callnative=1`;
         navigator.clipboard.writeText(amapUrl).then(() => {
                 alert('链接已复制');
            }).catch(err => {
                alert('复制失败，请手动复制链接: ' + amapUrl);
            });
        window.open(amapUrl, '_blank');
     });
   };

   // Add an info property for IITC's plugin system
   setup.info = plugin_info;
 
   // Make sure window.bootPlugins exists and is an array
   if (!window.bootPlugins) window.bootPlugins = [];
   // Add our startup hook
   window.bootPlugins.push(setup);
   // If IITC has already booted, immediately run the 'setup' function
   if (window.iitcLoaded && typeof setup === 'function') setup();
 }
 
 var script = document.createElement('script');
 var info = {};
 
 if (typeof GM_info !== 'undefined' && GM_info && GM_info.script) {
   info.script = {
     version: GM_info.script.version,
     name: GM_info.script.name,
     description: GM_info.script.description
   };
 }
 
 var textContent = document.createTextNode('(' + wrapper + ')(' + JSON.stringify(info) + ')');
 script.appendChild(textContent);
 (document.body || document.head || document.documentElement).appendChild(script);
