window.ZONE_DATA = {
  prologueSteps: [
    {
      time: "1986/4/25 13:05",
      mwt: 1600,
      maxMwt: 3200,
      event: "功率降至約 50%，一號渦輪機關閉",
      desc: "依照安全測試程序，4 號機組正準備模擬斷電後的渦輪慣性供電。請確認儀表讀數並簽核檢查表。",
      actionLabel: "確認參數並簽核檢查表",
      altLabel: "記錄低功率不穩定的異常備註",
      archiveUnlock: "pro_log_1"
    },
    {
      time: "1986/4/25 14:00",
      mwt: 1600,
      maxMwt: 3200,
      event: "開始關閉緊急冷卻系統（ECCS）",
      desc: "基輔電網調度要求延後測試，但緊急堆芯冷卻系統已依原計畫手動隔離。控制室內響起低沉提示音。",
      actionLabel: "手動關閉冷卻閥門",
      altLabel: "向值班長回報電網延後風險",
      archiveUnlock: null
    },
    {
      time: "1986/4/25 23:10",
      mwt: 1100,
      maxMwt: 3200,
      event: "電網需求滿足，繼續降低功率",
      desc: "夜班人員接手操作。此時反應堆已累積大量氙-135（中子毒物），功率開始難以穩定控制。",
      actionLabel: "依指令繼續降低功率",
      altLabel: "質疑氙中毒風險（仍須執行）",
      archiveUnlock: "pro_log_2"
    },
    {
      time: "1986/4/26 00:28",
      mwt: 500,
      maxMwt: 3200,
      event: "功率約 500 MWt，轉自動調節",
      desc: "切換至自動調節系統的瞬間，功率指標突然劇烈下滑。",
      actionLabel: "切換控制模式，緊盯指針",
      altLabel: null,
      archiveUnlock: null
    },
    {
      time: "1986/4/26 00:32",
      mwt: 30,
      maxMwt: 3200,
      event: "功率異常跌至約 30 MWt",
      desc: "反應堆幾乎停機。為挽救測試進度，操作團隊決定大幅抽出控制棒以強行拉升功率。",
      actionLabel: "抽出控制棒嘗試回升功率",
      altLabel: null,
      archiveUnlock: null
    },
    {
      time: "1986/4/26 01:23:04",
      mwt: 200,
      maxMwt: 3200,
      event: "渦輪進汽閥關閉，測試正式開始",
      desc: "反應堆內僅剩遠低於安全下限的控制棒，水泵流量下降導致蒸氣氣泡急劇增加，正空泡係數觸發功率失控攀升！",
      actionLabel: "按下測試啟動按鈕",
      altLabel: null,
      archiveUnlock: null
    },
    {
      time: "1986/4/26 01:23:40",
      mwt: 3200,
      maxMwt: 3200,
      event: "操作員按下 AZ-5 緊急停堆按鈕",
      desc: "警報全面尖鳴！控制棒頂端的石墨設計在插入瞬間反而引發局部反應性激增，控制棒卡在半途。",
      actionLabel: "按下紅色 AZ-5 緊急停堆",
      isAz5: true,
      altLabel: null,
      archiveUnlock: "pro_log_3"
    },
    {
      time: "1986/4/26 01:23:58",
      mwt: 3200,
      maxMwt: 3200,
      event: "第一次蒸氣爆炸與隨後的二次爆炸",
      desc: "劇烈震動掀翻重達千噸的反應堆上蓋，控制室燈光熄滅，耳鳴聲吞沒一切。",
      actionLabel: "在黑暗中站起身（繼續見證）",
      altLabel: null,
      archiveUnlock: null
    },
    {
      time: "1986/4/26 01:28",
      mwt: 0,
      maxMwt: 3200,
      event: "首批消防員抵達現場",
      desc: "視角切至廠區外部。暗夜中，石墨火光與藍紫色電離輝光映照在 4 號機組殘骸上空。",
      actionLabel: "記錄夜空中的電離輝光",
      altLabel: null,
      archiveUnlock: null
    },
    {
      time: "1986/4/27 14:00",
      mwt: 0,
      maxMwt: 3200,
      event: "開始疏散普里皮亞季",
      desc: "「請各位市民注意，由於核電廠發生不利的輻射狀況，請攜帶證件與必需品，預計暫離三天……」超過 1,100 輛巴士排滿空蕩街道。",
      actionLabel: "結束序章，以環境記錄員身份進入禁區",
      altLabel: null,
      archiveUnlock: "pro_log_4"
    }
  ],

  zones: [
    {
      id: "checkpoint",
      code: "A",
      name: "檢查站",
      realName: "迪佳季基（Dytiatky）禁區入口",
      role: "安全屋 · 教學 · 地圖終端",
      baseRad: 0.18,
      mapX: 0.22,
      mapY: 0.78,
      gps: [51.1135, 30.1232],
      landmark: "禁區入口鐵絲網與褪色標語",
      eraNotes: {
        1986: "軍車往來頻繁，路旁貼滿緊急隔離與去污指示牌，空氣中帶著潮濕灰塵味。",
        2000: "檢查站油漆剝落，鐵絲網生鏽，僅剩少數輪班人員與研究團隊進出。",
        2026: "灌木沿著圍欄蔓延，入口旁多了現代輻射監測顯示屏與紀念資訊牌。"
      },
      hotspots: [
        { x: 240, title: "值班室劑量登記簿", type: "archive", archiveId: "arc_chk_1", radBoost: 0.1 },
        { x: 520, title: "時間錨點：入口閘門", type: "anchor", radBoost: 0.2 },
        { x: 780, title: "廢棄去污噴淋架", type: "archive", archiveId: "arc_chk_2", radBoost: 0.3 }
      ],
      wildlife: ["紅狐"]
    },
    {
      id: "pripyat",
      code: "B",
      name: "普里皮亞季",
      realName: "廢棄原子能城（遊樂園與住宅區）",
      role: "主 Hub · 住宅探索 · 對比攝影",
      baseRad: 2.8,
      mapX: 0.36,
      mapY: 0.34,
      gps: [51.4045, 30.0542],
      landmark: "普里皮亞季遊樂園摩天輪",
      eraNotes: {
        1986: "原定 5 月 1 日開幕的遊樂園空無一人，公寓陽台仍掛著未收走的衣物。",
        2000: "瀝青廣場裂縫長出白樺樹苗，摩天輪黃色座艙開始斑駁鏽蝕。",
        2026: "整座城市幾乎被樹海吞沒，僅剩摩天輪頂端與高樓輪廓探出林冠。"
      },
      hotspots: [
        { x: 210, title: "第三小學散落的兒童畫", type: "archive", archiveId: "arc_pri_1", radBoost: 1.4 },
        { x: 500, title: "時間錨點：摩天輪廣場", type: "anchor", radBoost: 3.5 },
        { x: 760, title: "苔蘚覆蓋的熱點（切勿久留）", type: "archive", archiveId: "arc_pri_2", radBoost: 18.0 }
      ],
      wildlife: ["紅狐", "狼"]
    },
    {
      id: "red_forest",
      code: "C",
      name: "紅色森林",
      realName: "高污染松林帶",
      role: "劑量壓力區 · 生態觀察",
      baseRad: 14.5,
      mapX: 0.44,
      mapY: 0.46,
      gps: [51.3802, 30.0648],
      landmark: "枯紅松林與新生闊葉林邊緣",
      eraNotes: {
        1986: "承受最強放射性落塵的松樹在數週內枯死轉為鐵鏽紅，林間異常死寂。",
        2000: "枯死松幹陸續倒伏，土壤深處仍埋藏當年的污染木層，草叢開始覆蓋地面。",
        2026: "耐受度較高的白樺與灌木接管林地，遠處草原可見普氏野馬與鹿群足跡。"
      },
      hotspots: [
        { x: 260, title: "土壤採樣標記樁", type: "archive", archiveId: "arc_red_1", radBoost: 12.0 },
        { x: 540, title: "時間錨點：林緣觀測點", type: "anchor", radBoost: 16.0 },
        { x: 810, title: "2020 林火焦黑樹幹", type: "archive", archiveId: "arc_red_2", radBoost: 24.0 }
      ],
      wildlife: ["普氏野馬", "駝鹿與野豬"]
    },
    {
      id: "duga",
      code: "D",
      name: "杜加雷達",
      realName: "超視距巨型雷達陣列（切爾諾貝爾-2）",
      role: "垂直巨構 · 信號校準解謎",
      baseRad: 3.2,
      mapX: 0.27,
      mapY: 0.56,
      gps: [51.3053, 30.0657],
      landmark: "150 公尺高金屬雷達巨網",
      eraNotes: {
        1986: "高度機密的冷戰設施突然停機，「俄羅斯啄木鳥」短波干擾信號就此沉寂。",
        2000: "龐大鋼鐵桁架在風中發出低頻金屬共鳴，控制機房佈滿灰塵與拆空機櫃。",
        2026: "森林包圍了巨型雷達底座，偶爾能聽見北方林區的野生動物回聲。"
      },
      hotspots: [
        { x: 250, title: "短波接收機日誌", type: "archive", archiveId: "arc_duga_1", radBoost: 1.5 },
        { x: 520, title: "時間錨點：雷達主陣列下方", type: "anchor", radBoost: 2.2 },
        { x: 770, title: "高塔風聲與信號校準箱", type: "puzzle", archiveId: "arc_duga_2", radBoost: 4.5 }
      ],
      wildlife: ["棕熊", "猞猁"]
    },
    {
      id: "cooling_pond",
      code: "E",
      name: "冷卻池",
      realName: "反應堆人工冷卻水體",
      role: "水域探索 · 生態棲地",
      baseRad: 4.8,
      mapX: 0.67,
      mapY: 0.45,
      gps: [51.3755, 30.1325],
      landmark: "冷卻池混凝土堤岸與蘆葦濕地",
      eraNotes: {
        1986: "寬闊的人工水池保持滿水位，水面漂浮著隔離浮標與監測船。",
        2000: "最後一座反應堆關閉後水泵逐步停運，混凝土堤緣開始浮現水痕。",
        2026: "水位大幅下降，露出廣闊沙洲與蘆葦濕地，成為候鳥與水生生物棲息地。"
      },
      hotspots: [
        { x: 230, title: "水質沉積物監測報告", type: "archive", archiveId: "arc_pond_1", radBoost: 3.8 },
        { x: 510, title: "時間錨點：冷卻池長堤", type: "anchor", radBoost: 4.0 },
        { x: 790, title: "濕地鳥類觀察筆記", type: "archive", archiveId: "arc_pond_2", radBoost: 2.0 }
      ],
      wildlife: ["駝鹿與野豬", "紅狐"]
    },
    {
      id: "nsc",
      code: "F",
      name: "新安全封閉體",
      realName: "4 號反應堆（石棺 / 巨型拱頂）",
      role: "終章 · 時間錨點 · 超高熱點",
      baseRad: 42.0,
      mapX: 0.56,
      mapY: 0.36,
      gps: [51.3895, 30.0991],
      landmark: "4 號反應堆石棺與新安全封閉體拱頂",
      eraNotes: {
        1986: "數十萬清理人員冒著極高劑量，在數月內倉促築起鋼筋混凝土「石棺」。",
        2000: "石棺出現裂縫與滲水，支架臨時加固，國際團隊正規劃百年級封閉工程。",
        2026: "高達 108 公尺的新安全封閉體（NSC）巨型拱頂完整覆蓋舊石棺，設計壽命至少 100 年。"
      },
      hotspots: [
        { x: 220, title: "石棺施工日誌（1986）", type: "archive", archiveId: "arc_nsc_1", radBoost: 85.0 },
        { x: 500, title: "時間錨點：4 號反應堆觀景台", type: "anchor", radBoost: 60.0 },
        { x: 790, title: "NSC 移交與 2022 斷電紀錄", type: "archive", archiveId: "arc_nsc_2", radBoost: 110.0 }
      ],
      wildlife: ["狼"]
    },
    {
      id: "chernobyl_town",
      code: "G",
      name: "切爾諾貝爾市",
      realName: "禁區行政與員工生活區",
      role: "補給 · 檔案館 · 紀念碑",
      baseRad: 0.35,
      mapX: 0.72,
      mapY: 0.74,
      gps: [51.2763, 30.2219],
      landmark: "蘇聯式檔案館與消防員紀念碑",
      eraNotes: {
        1986: "市區改為清理指揮與後勤樞紐，牆上張貼著輪班表與緊急通訊頻率。",
        2000: "僅剩輪班工程師與科學家駐守，街角立起「獻給拯救世界的人」消防員紀念碑。",
        2026: "寧靜的小鎮街道與現代檔案館並存，記錄著四十年來的科學數據與人類記憶。"
      },
      hotspots: [
        { x: 260, title: "「獻給拯救世界的人」紀念碑", type: "archive", archiveId: "arc_town_1", radBoost: 0.1 },
        { x: 530, title: "時間錨點：禁區檔案館廣場", type: "anchor", radBoost: 0.1 },
        { x: 780, title: "2026 當代輻射衰變總結報告", type: "archive", archiveId: "arc_town_2", radBoost: 0.15 }
      ],
      wildlife: ["紅狐", "猞猁"]
    }
  ],

  archives: {
    pro_log_1: { title: "4 號機組交接檢查表（1986/4/25）", zone: "序章", body: "13:05 功率降至 50%。記錄顯示基輔電網要求暫緩進一步降載，機組在緊急冷卻系統關閉狀態下持續運轉數小時。" },
    pro_log_2: { title: "夜班操作備忘錄", zone: "序章", body: "氙-135 中毒導致堆芯反應性大幅下降。值班人員對低功率下的 RBMK 穩定性表達憂慮，但測試指令未撤回。" },
    pro_log_3: { title: "AZ-5 停堆迴路技術紀錄", zone: "序章", body: "01:23:40 按下緊急停堆。因控制棒末端含石墨位移段，插入初期短暫增加堆芯底部反應性，觸發不可逆功率驟升。" },
    pro_log_4: { title: "普里皮亞季 14:00 疏散廣播稿", zone: "序章", body: "「親愛的同志們，城市將於今日開始臨時疏散。請攜帶身份證件、必要物品與三日糧食。」大多數居民此後再未返家。" },
    arc_chk_1: { title: "迪佳季基檢查站劑量登記簿", zone: "A. 檢查站", body: "30 公里禁區劃定後，約 11.6 萬人於首批疏散中撤離。每輛進出車輛皆須接受輪胎與底盤輻射檢測。" },
    arc_chk_2: { title: "臨時去污作業手冊", zone: "A. 檢查站", body: "安全屋背景劑量維持在 0.1–0.3 μSv/h。記錄員若單次累積過高，必須立即撤離回站休息並同步樣本。" },
    arc_pri_1: { title: "第三小學教室遺留的兒童畫", zone: "B. 普里皮亞季", body: "畫紙上描繪著即將開幕的五月一日遊樂園與鮮黃色摩天輪，角落寫著未完成的日期：1986 年 4 月。" },
    arc_pri_2: { title: "普里皮亞季苔蘚熱點測量單", zone: "B. 普里皮亞季", body: "即使相隔數十年，雨水沖刷匯聚處與厚重苔蘚仍會截留放射性微粒，劑量率可比十公尺外的柏油路高出數十倍。" },
    arc_red_1: { title: "紅色森林土壤污染剖面", zone: "C. 紅色森林", body: "IAEA 表面污染資料顯示，此區沉積大量銫-137、鍶-90 與鈽同位素。松樹對輻射高度敏感，因而迅速枯紅。" },
    arc_red_2: { title: "2020 年禁區森林大火監測紀錄", zone: "C. 紅色森林", body: "Copernicus 衛星測繪顯示，2020 年春季乾旱引發大規模林火，濃煙與灰燼提醒世人禁區仍具次生擴散風險。" },
    arc_duga_1: { title: "超視距雷達停機日誌", zone: "D. 杜加雷達", body: "這座代號「切爾諾貝爾-2」的巨型陣列曾耗電驚人，事故後因高污染與高昂維護費永久廢棄於松林深處。" },
    arc_duga_2: { title: "短波信號校準記錄（解謎解鎖）", zone: "D. 杜加雷達", body: "成功校準遺留監測天線後，接收到一段 1986 年末的氣象與風向自動播報錄音，證實落塵隨高空風向北偏西擴散。" },
    arc_pond_1: { title: "冷卻池水位退卻與生態轉型", zone: "E. 冷卻池", body: "隨核電廠全面除役停泵，冷卻池水位逐年下降，原本的混凝土岸壁逐漸被蘆葦與濕地鳥類接管。" },
    arc_pond_2: { title: "濕地鳥類與魚群觀察報告", zone: "E. 冷卻池", body: "缺少人類捕撈與干擾後，水域生物量顯著增長；科學家持續追蹤底泥中放射性核種的長期遷移。" },
    arc_nsc_1: { title: "1986 石棺緊急施工日誌", zone: "F. 新安全封閉體", body: "超過 60 萬名清理人員參與善後。石棺在極端輻射下於 1986 年底倉促完工，1990 年代起結構老化並出現滲水。" },
    arc_nsc_2: { title: "新安全封閉體與 2022 危機紀錄", zone: "F. 新安全封閉體", body: "2016–2019 年滑裝到位的新安全封閉體（NSC）設計壽命逾百年；2022 年俄烏戰爭期間禁區一度遭佔領並斷電，突顯當代核安挑戰。" },
    arc_town_1: { title: "紀念碑銘文：獻給拯救世界的人", zone: "G. 切爾諾貝爾市", body: "紀念 1986 年凌晨首批衝入現場撲滅屋頂火勢的消防員與廠區技術人員，他們阻止了火勢蔓延至 3 號反應堆。" },
    arc_town_2: { title: "2026 年當代輻射狀況評估", zone: "G. 切爾諾貝爾市", body: "四十年後，半衰期約 30 年的銫-137 已衰變約 60%，但鍶-90 與鈽仍長期存在。自然已強韌回歸，而警戒從未結束。" },
    arc_photo_compare: { title: "【隱藏檔案】跨越四十年的凝視", zone: "對比攝影解鎖", body: "你在同一地標分別記錄了 1986 與 2026 的影像。當人類退場，灰燼終被深綠覆蓋，但計數器的滴答聲提醒我們銘記代價。" }
  },

  evolutionTimeline: [
    { year: "1986", state: "4 號反應堆爆炸，放射性物質持續釋放約 10 天；石棺在數月內倉促建成。" },
    { year: "1986–1990", state: "30 公里禁區劃定，約 11.6 萬人首批疏散，數百村莊廢棄。" },
    { year: "1990s", state: "石棺老化，雨水滲入，結構不穩並加裝臨時支架。" },
    { year: "1998", state: "普氏野馬重新引入禁區，開啟野生動物繁盛篇章。" },
    { year: "2016–2019", state: "新安全封閉體（NSC）滑裝到位並移交烏克蘭，設計壽命至少 100 年。" },
    { year: "2020", state: "禁區發生大規模森林大火，燒毀大片林地並造成橙色煙霧。" },
    { year: "2022", state: "俄烏戰爭期間禁區被佔領，監測與電力設施一度受損斷電。" },
    { year: "2026", state: "銫-137 已衰變約 60%，但鍶-90 與鈽仍長期存在；深綠森林與野生動物繁盛。" }
  ],

  wildlife: [
    { name: "普氏野馬", role: "標誌性物種，任務目標", areas: "草原、雪地、紅色森林邊緣", icon: "🐎" },
    { name: "狼", role: "頂級掠食者，環境狀態指示", areas: "全區，夜間與樹林為主", icon: "🐺" },
    { name: "棕熊", role: "罕見邂逅，解鎖生態紀錄", areas: "北方森林、杜加雷達周邊", icon: "🐻" },
    { name: "猞猁", role: "難以察覺的觀察目標", areas: "密林、廢棄村莊", icon: "🐱" },
    { name: "駝鹿與野豬", role: "日常生態氛圍", areas: "冷卻池沼澤、道路邊緣", icon: "🦌" },
    { name: "紅狐", role: "靠近人類遺跡的機會主義者", areas: "普里皮亞季、檢查站", icon: "🦊" }
  ],

  references: [
    "德國聯邦輻射防護局（BfS）切爾諾貝爾事故與當代環境污染專頁",
    "World Nuclear Association — Chernobyl Accident Appendix 1（事故時序）",
    "IAEA《The International Chernobyl Project》表面污染圖與歐洲銫沉積圖集",
    "ESA Copernicus Sentinel-2 衛星影像與 2020 火災測繪資料",
    "EBRD — Making Chornobyl Safe（新安全封閉體工程資料）",
    "OpenStreetMap / USGS SRTM / AP News（2026）禁區生態報道"
  ]
};
