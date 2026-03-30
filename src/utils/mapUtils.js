/**
 * 初始化百度地图
 * @param {string} domId 地图容器ID
 * @param {number} lat 纬度
 * @param {number} lng 经度
 * @param {number} zoom 缩放级别
 * @returns {BMap.Map} 地图实例
 */
export function initMap(domId, lat, lng, zoom = 15) {
  if (!window.BMap) {
    throw new Error('百度地图API未加载，请检查AK密钥或网络');
  }
  const map = new window.BMap.Map(domId);
  const point = new window.BMap.Point(lng, lat);
  map.centerAndZoom(point, zoom);
  map.enableScrollWheelZoom(true);
  map.addControl(new window.BMap.MapTypeControl());
  map.addControl(new window.BMap.ScaleControl());
  map.addControl(new window.BMap.NavigationControl());
  console.log('百度地图初始化成功');
  return map;
}

/**
 * 获取当前定位
 * @param {BMap.Map} map 地图实例
 * @returns {Promise<BMap.Point>} 定位点
 */
export function getCurrentLocation(map) {
  return new Promise((resolve, reject) => {
    const geolocation = new window.BMap.Geolocation();
    geolocation.getCurrentPosition(function (result) {
      if (this.getStatus() === window.BMAP_STATUS_SUCCESS) {
        resolve(result.point);
      } else {
        reject(new Error(`定位失败：${this.getStatus()}`));
      }
    }, {
      enableHighAccuracy: true,
      timeout: 8000
    });
  });
}

/**
 * 路线规划（步行）
 * @param {BMap.Map} map 地图实例
 * @param {number} startLng 起点经度
 * @param {number} startLat 起点纬度
 * @param {number} endLng 终点经度
 * @param {number} endLat 终点纬度
 */
export function planRoute(map, startLng, startLat, endLng, endLat) {
  const walking = new window.BMap.WalkingRoute(map, {
    renderOptions: { map: map, panel: 'map' }
  });
  const start = new window.BMap.Point(startLng, startLat);
  const end = new window.BMap.Point(endLng, endLat);
  walking.search(start, end);
}

/**
 * 添加景点标记
 * @param {BMap.Map} map 地图实例
 * @param {Array} spots 景点列表
 * @param {BMap.Marker|null} currentMarker 当前标记点（用于移除）
 * @returns {void}
 */
export function addScenicMarkers(map, spots, currentMarker) {
  if (currentMarker) {
    map.removeOverlay(currentMarker);
  }
  spots.forEach(spot => {
    const point = new window.BMap.Point(spot.lng, spot.lat);
    const marker = new window.BMap.Marker(point);
    map.addOverlay(marker);
    marker.addEventListener('click', function () {
      const infoWindow = new window.BMap.InfoWindow(
        `<strong>${spot.name}</strong><br>${spot.description}`,
        { width: 200, height: 80 }
      );
      this.openInfoWindow(infoWindow);

      // 触发景点点击事件，用于虚拟人讲解
      const event = new CustomEvent('attraction-clicked', {
        detail: {
          id: spot.id,
          name: spot.name,
          latitude: spot.lat,
          longitude: spot.lng,
          description: spot.description,
          hasGuide: spot.guide_text || spot.guide_audio_url // 如果有讲解字段
        }
      });
      window.dispatchEvent(event);
    });
  });
}

/**
 * 搜索地点
 * @param {BMap.Map} map 地图实例
 * @param {string} keyword 搜索关键词
 * @returns {Promise<BMap.Point>} 搜索结果点
 */
export function searchLocation(map, keyword) {
  return new Promise((resolve, reject) => {
    if (!keyword) {
      reject(new Error('请输入搜索内容'));
      return;
    }
    const localSearch = new window.BMap.LocalSearch(map, {
      onSearchComplete: function (results) {
        if (localSearch.getStatus() === window.BMAP_STATUS_SUCCESS) {
          const firstResult = results.getPlan(0)?.getStart(0);
          if (firstResult) {
            resolve(firstResult.point);
          } else {
            reject(new Error('未找到相关地点'));
          }
        } else {
          reject(new Error('搜索失败，请重试'));
        }
      }
    });
    localSearch.search(keyword);
  });
}

/**
 * Improved place search helper. Prefer POI results and fallback to route plans.
 * @param {BMap.Map} map
 * @param {string} keyword
 * @returns {Promise<BMap.Point>}
 */
export function searchLocationByPoi(map, keyword) {
  return new Promise((resolve, reject) => {
    if (!keyword || !keyword.trim()) {
      reject(new Error('Please enter a location keyword'));
      return;
    }

    const localSearch = new window.BMap.LocalSearch(map, {
      pageCapacity: 10,
      onSearchComplete(results) {
        if (localSearch.getStatus() !== window.BMAP_STATUS_SUCCESS) {
          reject(new Error('Search failed, please retry'));
          return;
        }

        let point = null;

        if (typeof results.getCurrentNumPois === 'function' && results.getCurrentNumPois() > 0) {
          point = results.getPoi(0)?.point || null;
        }

        if (!point && typeof results.getPlan === 'function') {
          point = results.getPlan(0)?.getStart?.(0)?.point || null;
        }

        if (point) {
          resolve(point);
        } else {
          reject(new Error('No matching location found'));
        }
      }
    });

    localSearch.search(keyword.trim());
  });
}
