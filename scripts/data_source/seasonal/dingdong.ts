import type { SeasonalFood, SeasonalData } from '../../recommendation/types';

const MCP_URL = 'http://192.168.50.98:8399/mcp';
const DINGDONG_PACKAGE = 'com.yaya.zone';
const DEVICE_ADDR = '192.168.50.98:38635';

/**
 * MCP JSON-RPC 调用
 */
async function mcpCall(tool: string, args: Record<string, any> = {}): Promise<any> {
  const response = await fetch(MCP_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      jsonrpc: '2.0',
      method: 'tools/call',
      params: { name: tool, arguments: args },
      id: Date.now(),
    }),
  });
  return response.json();
}

/**
 * 获取当前 APP
 */
async function getCurrentApp(): Promise<string | null> {
  try {
    const result = await mcpCall('get_current_app', {});
    return result?.result?.packageName || null;
  } catch (error) {
    console.error('[Dingdong] get_current_app error:', error);
    return null;
  }
}

/**
 * 启动叮咚买菜
 */
export async function launchDingdong(): Promise<boolean> {
  try {
    // 使用 adb 启动叮咚
    const { exec } = await import('child_process');
    await new Promise<void>((resolve, reject) => {
      exec(
        `/tmp/platform-tools/adb -s ${DEVICE_ADDR} shell am start -n ${DINGDONG_PACKAGE}/.ui.SplashActivity`,
        (err) => {
          if (err) reject(err);
          else resolve();
        }
      );
    });
    // 等待启动
    await new Promise(r => setTimeout(r, 3000));
    return true;
  } catch (error) {
    console.error('[Dingdong] launchDingdong error:', error);
    return false;
  }
}

/**
 * 截图
 */
export async function screenshot(): Promise<string | null> {
  try {
    const result = await mcpCall('screenshot', {});
    if (result?.result?.base64) {
      return Buffer.from(result.result.base64, 'base64').toString('base64');
    }
    return null;
  } catch (error) {
    console.error('[Dingdong] screenshot error:', error);
    return null;
  }
}

/**
 * 获取 UI 树
 */
export async function getViewTree(): Promise<any | null> {
  try {
    const result = await mcpCall('get_view_tree', { interactive_only: false });
    return result?.result || null;
  } catch (error) {
    console.error('[Dingdong] get_view_tree error:', error);
    return null;
  }
}

/**
 * 点击元素
 */
async function tap(ref: string): Promise<boolean> {
  try {
    const result = await mcpCall('tap', { ref });
    return result?.success || false;
  } catch (error) {
    console.error('[Dingdong] tap error:', error);
    return false;
  }
}

/**
 * 输入文字（支持中文）
 */
async function inputText(text: string): Promise<boolean> {
  try {
    const result = await mcpCall('input_text', { text });
    return result?.success || false;
  } catch (error) {
    console.error('[Dingdong] input_text error:', error);
    return false;
  }
}

/**
 * 按返回键
 */
async function pressBack(): Promise<boolean> {
  try {
    const result = await mcpCall('press_back', {});
    return result?.success || false;
  } catch (error) {
    console.error('[Dingdong] press_back error:', error);
    return false;
  }
}

/**
 * 从 UI 树中解析商品列表
 */
function parseProductList(viewTree: any): SeasonalFood[] {
  const products: SeasonalFood[] = [];
  
  if (!viewTree?.tree) return products;

  // 递归遍历查找商品节点
  const traverse = (node: any) => {
    if (node.className?.includes('Text') && node.text) {
      const text = node.text;
      // 匹配价格格式：¥xx.xx 或 xx.xx元
      const priceMatch = text.match(/¥?(\d+\.?\d*)/);
      if (priceMatch) {
        const name = text.replace(/¥?\d+\.?\d*/g, '').replace(/[\s\u4e00-\u9fa5]+/g, ' ').trim();
        if (name.length > 1 && name.length < 20) {
          products.push({
            name,
            price: parseFloat(priceMatch[1]),
            category: '待分类',
          });
        }
      }
    }
    if (node.children) {
      node.children.forEach(traverse);
    }
  };

  traverse(viewTree.tree);
  return products;
}

/**
 * 采集叮咚时令数据
 */
export async function fetchDingdongSeasonal(): Promise<SeasonalData> {
  const result: SeasonalData = {
    updateTime: new Date().toISOString(),
    availableFoods: [],
    specials: [],
  };

  try {
    // 检查是否在叮咚
    const currentApp = await getCurrentApp();
    if (currentApp !== DINGDONG_PACKAGE) {
      console.log('[Dingdong] Not in Dingdong app, launching...');
      await launchDingdong();
      await new Promise(r => setTimeout(r, 2000));
    }

    // 获取首页数据
    const viewTree = await getViewTree();
    if (viewTree) {
      const products = parseProductList(viewTree);
      result.availableFoods = products;
      
      // 简单区分特价（价格 < 10 的认为是特价）
      result.specials = products.filter(p => p.price && p.price < 15);
    }

  } catch (error) {
    console.error('[Dingdong] fetchDingdongSeasonal error:', error);
  }

  return result;
}

/**
 * 搜索商品
 */
export async function searchProduct(keyword: string): Promise<SeasonalFood[]> {
  try {
    // 确保在叮咚
    const currentApp = await getCurrentApp();
    if (currentApp !== DINGDONG_PACKAGE) {
      await launchDingdong();
      await new Promise(r => setTimeout(r, 2000));
    }

    // 输入搜索关键词
    await inputText(keyword);
    await new Promise(r => setTimeout(r, 500));

    // 点击搜索按钮（需要根据实际 UI 定位）
    const viewTree = await getViewTree();
    // 查找搜索按钮并点击
    // TODO: 实现搜索按钮定位逻辑

    await new Promise(r => setTimeout(r, 1000));

    // 获取搜索结果
    const resultTree = await getViewTree();
    return parseProductList(resultTree);

  } catch (error) {
    console.error('[Dingdong] searchProduct error:', error);
    return [];
  }
}

/**
 * 获取今日特价
 */
export async function getTodaySpecials(): Promise<SeasonalFood[]> {
  const seasonal = await fetchDingdongSeasonal();
  return seasonal.specials;
}
