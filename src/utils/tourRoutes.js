// 预设路线配置
export const tourRoutes = [
  {
    id: 'route_1',
    name: '校园经典游览路线',
    description: '游览校园最具代表性的景点',
    duration: '约30分钟',
    waypoints: [
      {
        id: 'wp_1',
        name: '校门',
        latitude: 39.9042,
        longitude: 116.4074,
        description: '欢迎来到我们的校园！这里是校园的主入口，建于1950年，见证了学校70多年的发展历程。',
        arrivalRadius: 20, // 到达半径（米）- 改为20米
        autoPlay: true // 到达后自动播报
      },
      {
        id: 'wp_2',
        name: '图书馆',
        latitude: 39.9052,
        longitude: 116.4084,
        description: '这是我们的图书馆，藏书超过100万册，是学生学习的好地方。图书馆采用现代化设计，配备了先进的电子阅览室和自习区。',
        arrivalRadius: 50,
        autoPlay: true
      },
      {
        id: 'wp_3',
        name: '教学楼',
        latitude: 39.9062,
        longitude: 116.4094,
        description: '主教学楼是学校的教学中心，拥有现代化的多媒体教室和实验室，为学生提供优质的教学环境。',
        arrivalRadius: 50,
        autoPlay: true
      },
      {
        id: 'wp_4',
        name: '体育馆',
        latitude: 39.9032,
        longitude: 116.4064,
        description: '综合体育馆设施齐全，包括篮球场、羽毛球场、游泳池等，是学生锻炼身体的好去处。',
        arrivalRadius: 50,
        autoPlay: true
      }
    ]
  },
  {
    id: 'route_2',
    name: '学习生活路线',
    description: '了解校园的学习和生活设施',
    duration: '约20分钟',
    waypoints: [
      {
        id: 'wp_5',
        name: '图书馆',
        latitude: 39.9052,
        longitude: 116.4084,
        description: '图书馆是知识的海洋，这里有丰富的学习资源等待你探索。',
        arrivalRadius: 50,
        autoPlay: true
      },
      {
        id: 'wp_6',
        name: '食堂',
        latitude: 39.9045,
        longitude: 116.4070,
        description: '学生食堂提供多样化的美食选择，价格实惠，营养均衡。',
        arrivalRadius: 50,
        autoPlay: true
      },
      {
        id: 'wp_7',
        name: '宿舍区',
        latitude: 39.9038,
        longitude: 116.4078,
        description: '学生宿舍环境舒适，配备空调、热水等设施，是同学们温馨的家。',
        arrivalRadius: 50,
        autoPlay: true
      }
    ]
  },
  {
    id: 'route_3',
    name: '文化艺术路线',
    description: '探索校园的文化艺术氛围',
    duration: '约25分钟',
    waypoints: [
      {
        id: 'wp_8',
        name: '艺术中心',
        latitude: 39.9048,
        longitude: 116.4088,
        description: '艺术中心是校园文化活动的重要场所，经常举办音乐会、画展等活动。',
        arrivalRadius: 50,
        autoPlay: true
      },
      {
        id: 'wp_9',
        name: '校史馆',
        latitude: 39.9055,
        longitude: 116.4075,
        description: '校史馆记录了学校的发展历程，展示了历代师生的杰出成就。',
        arrivalRadius: 50,
        autoPlay: true
      },
      {
        id: 'wp_10',
        name: '文化广场',
        latitude: 39.9042,
        longitude: 116.4082,
        description: '文化广场是学生活动的中心，这里经常举办各种文化活动和社团表演。',
        arrivalRadius: 50,
        autoPlay: true
      }
    ]
  }
];

// 计算两点之间的距离（米）
export function calculateDistance(lat1, lon1, lat2, lon2) {
  const R = 6371000; // 地球半径（米）
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

// 检查是否到达某个地点
export function checkArrival(currentLat, currentLon, targetLat, targetLon, radius) {
  const distance = calculateDistance(currentLat, currentLon, targetLat, targetLon);
  return distance <= radius;
}
