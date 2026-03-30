import db from '../database/db.js';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// 示例讲解内容
const guideExamples = [
  {
    name: '图书馆',
    guide_text: '欢迎来到学校图书馆！这里是知识的海洋，藏书超过百万册。图书馆共五层，一楼是服务台和报刊阅览区，二楼是社会科学图书区，三楼是自然科学图书区，四楼是电子阅览室和多媒体中心，五楼是自习室和研讨室。开放时间为每天8:00到22:00，节假日照常开放。记得带校园卡刷卡进入哦！',
    guide_duration: 45,
    guide_trigger_distance: 50.0
  },
  {
    name: '教学楼',
    guide_text: '这里是学校的教学主楼，共有六层，包含50多个教室和10个多媒体教室。大楼采用现代化设计，配备中央空调和智能教学设备。一楼有咖啡厅和休息区，是同学们课后讨论的好去处。教学楼周边绿树成荫，环境优美，是学习思考的理想场所。',
    guide_duration: 40,
    guide_trigger_distance: 50.0
  },
  {
    name: '体育馆',
    guide_text: '学校体育馆是师生们锻炼身体的好地方！馆内设有篮球场、羽毛球场、乒乓球室和健身房。室外还有标准足球场和跑道。开放时间为每天早上6:00到晚上10:00。每周一、三、五下午有免费的健身指导课程。记得穿着运动服装和运动鞋入场哦！',
    guide_duration: 35,
    guide_trigger_distance: 50.0
  },
  {
    name: '学生食堂',
    guide_text: '这里是学生食堂，提供丰富多样的餐饮选择。一楼是大众餐区，价格实惠；二楼是特色小吃区，有各地风味美食；三楼是清真食堂和西餐厅。开放时间为早餐6:30-8:30，午餐11:00-13:00，晚餐17:00-19:00。支持校园卡和移动支付，方便快捷！',
    guide_duration: 38,
    guide_trigger_distance: 30.0
  },
  {
    name: '实验楼',
    guide_text: '实验楼是学校的科研重地，包含物理、化学、生物等多个实验室。大楼采用先进的通风和安全系统，确保实验安全。一楼有化学品储藏室和设备管理室，二楼以上是各专业实验室。进入实验室需要提前预约并穿着实验服，安全第一！',
    guide_duration: 40,
    guide_trigger_distance: 50.0
  }
];

// 为景点添加讲解内容
async function addGuideContent() {
  console.log('开始为景点添加讲解内容...');

  for (const example of guideExamples) {
    // 查找对应的景点
    db.get(
      'SELECT id FROM attractions WHERE name = ?',
      [example.name],
      (err, attraction) => {
        if (err) {
          console.error(`查询景点 "${example.name}" 失败:`, err.message);
          return;
        }

        if (attraction) {
          // 更新景点讲解内容
          db.run(
            `UPDATE attractions SET
              guide_text = ?,
              guide_duration = ?,
              guide_trigger_distance = ?,
              updated_at = CURRENT_TIMESTAMP
             WHERE id = ?`,
            [
              example.guide_text,
              example.guide_duration,
              example.guide_trigger_distance,
              attraction.id
            ],
            function(err) {
              if (err) {
                console.error(`更新景点 "${example.name}" 讲解失败:`, err.message);
              } else if (this.changes > 0) {
                console.log(`✅ 已为 "${example.name}" 添加讲解内容`);
              } else {
                console.log(`⚠️  景点 "${example.name}" 未更新`);
              }
            }
          );
        } else {
          console.log(`⚠️  未找到景点: "${example.name}"，跳过`);
        }
      }
    );
  }

  // 等待所有更新完成（简单延迟）
  setTimeout(() => {
    console.log('讲解内容添加完成！');
    console.log('可以运行以下命令测试虚拟人讲解功能：');
    console.log('1. 重新启动后端服务: npm start');
    console.log('2. 访问前端页面: http://localhost:5173');
    console.log('3. 点击地图上的景点标记触发讲解');
    console.log('4. 或使用虚拟导游面板查看附近景点');
    db.close();
  }, 2000);
}

// 执行
addGuideContent().catch(err => {
  console.error('添加讲解内容失败:', err);
  db.close();
});