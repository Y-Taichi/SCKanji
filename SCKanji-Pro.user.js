// ==UserScript==
// @name         SCKanji Pro
// @namespace    https://github.com/Y-Taichi/SCKanji
// @version      1.0.0
// @description  Pro edition of SCKanji: UI-safe Simplified Chinese local font switcher, Full/Shinjitai modes, Japanese phrase conversion, and custom rules.
// @description:ja SCKanji Pro版：UIを崩さないローカル簡体字フォント切替・完全版/新字体モード切替・熟語文脈変換・カスタムルール/除外文字設定に対応。
// @author       Y-Taichi
// @license      MIT
// @homepageURL  https://github.com/Y-Taichi/SCKanji
// @supportURL   https://github.com/Y-Taichi/SCKanji/issues
// @updateURL    https://raw.githubusercontent.com/Y-Taichi/SCKanji/main/SCKanji-Pro.user.js
// @downloadURL  https://raw.githubusercontent.com/Y-Taichi/SCKanji/main/SCKanji-Pro.user.js
// @match        *://*/*
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_registerMenuCommand
// @grant        GM_unregisterMenuCommand
// @run-at       document-idle
// ==/UserScript==

(function () {
  'use strict';

  // Compact alternating [source, simplified] Unicode code-point pairs generated from data/
  const FULL_MAP_PAIRS = '㑯㑔㑳㑇㑶㐹㓨刾㗲𠵾㘚㘎㜄㚯㜏㛣㜢𡞱㠏㟆㠣𫵷㥮㤘㩜㨫㩳㧐㩵擜㺏𤠋䀋盐䁪𥇢䁻䀥䃮鿎䊷䌶䋙䌺䋚䌻䋹䌿䋻䌾䍦䍠䎱䎬䓣𬜯䙡䙌䜀䜧䝼䞍䡵𫟦䥇䦂䥑鿏䥕𬭯䥱䥾䦛䦶䦟䦷䧢𨸟䮄𫠊䯀䯅䰾鲃䱷䲣䱽䲝䲁鳚䲘鳤䴉鹮丟丢両两並并乗乘乾干亀龟亂乱亙亘亜亚亞亚仏佛仮假伝传佇伫佈布佔占併并來来侖仑価价侭尽侶侣侷局俁俣係系俔伣俠侠俥伡俬私倀伥倂并倆俩倈俫倉仓個个們们倖幸倣仿値值倫伦倲㑈倶俱倹俭偉伟偑㐽側侧偵侦偽伪傌㐷傑杰傖伧傘伞備备傢家傭佣傯偬傳传傴伛債债傷伤傾倾僂偻僅仅僉佥僑侨僕仆僞伪僤𫢸僥侥僨偾僱雇價价儀仪儁俊儂侬億亿儈侩儉俭儎傤儐傧儔俦儕侪儘尽償偿優优儲储儷俪儸㑩儺傩儻傥儼俨兇凶兌兑兎兔児儿兒儿兗兖內内兩两円圆冊册冑胄冨富冪幂凈净凍冻凜凛処处凱凯別别刪删剄刭則则剋克剎刹剗刬剛刚剝剥剣剑剤剂剮剐剰剩剴剀創创剷铲劃划劄札劇剧劉刘劊刽劌刿劍剑劏㓥劑剂劚㔉労劳効效勁劲勅敕動动務务勛勋勝胜勞劳勢势勣𪟝勧劝勩勚勱劢勲勋勳勋勵励勸劝勻匀匭匦匯汇匱匮區区協协単单卹恤卻却卽即厙厍厠厕厤历厭厌厲厉厳严厴厣參参叄叁収收叡睿叢丛吳吴吶呐呂吕呉吴呑吞呪咒咼呙員员唄呗唖哑唸念問问啓启啞哑啟启啢唡喎㖞喚唤喩喻喪丧喫吃喬乔單单喲哟営营嗆呛嗇啬嗊唝嗎吗嗚呜嗩唢嗰𠮶嗶哔嘆叹嘍喽嘓啯嘔呕嘖啧嘗尝嘜唛嘩哗嘮唠嘯啸嘰叽嘵哓嘸呒嘽啴噁恶噓嘘噚㖊噛啮噝咝噠哒噥哝噦哕噯嗳噲哙噴喷噸吨噹当嚀咛嚇吓嚌哜嚐尝嚕噜嚙啮嚢囊嚥咽嚦呖嚧𠰷嚨咙嚮向嚲亸嚳喾嚴严嚶嘤囀啭囁嗫囂嚣囅冁囈呓囉啰囌苏囑嘱団团囪囱囲围図图圇囵國国圍围圏圈園园圓圆圖图團团圧压垻坝埜野埡垭埨𫭢埰采執执堅坚堊垩堖垴堝埚堯尧報报場场塁垒塊块塋茔塏垲塒埘塗涂塚冢塡填塢坞塤埙塩盐塵尘塸𫭟塹堑塿𪣻墊垫増增墜坠墠𫮃墮堕墰坛墳坟墶垯墻墙墾垦壇坛壊坏壋垱壌壤壎埙壓压壗𡋤壘垒壙圹壚垆壜坛壞坏壟垄壠垅壢坜壩坝壪塆壯壮壱壹売卖壷壶壺壶壼壸壽寿変变夠够夢梦夥伙夾夹奐奂奧奥奨奖奩奁奪夺奬奖奮奋奼姹妝妆妬妒姉姊姍姗姦奸姫姬娙𫰛娛娱娯娱婁娄婦妇婭娅媧娲媯妫媰㛀媼媪媽妈嫋袅嫗妪嫵妩嫺娴嫻娴嫿婳嬀妫嬃媭嬈娆嬋婵嬌娇嬙嫱嬡嫒嬢娘嬤嬷嬪嫔嬰婴嬸婶孃娘孋㛤孌娈孫孙學学孻𡥧孿孪実实宮宫寀采寛宽寢寝實实寧宁審审寫写寬宽寳宝寵宠寶宝対对専专將将專专尋寻對对導导尭尧尷尴屆届屍尸屓屃屜屉屢屡層层屨屦屬属岡冈峯峰峴岘島岛峽峡崍崃崑昆崗岗崙仑崢峥崬岽嵐岚嵗岁嵽𫶇嵾㟥嶁嵝嶄崭嶇岖嶋岛嶔嵚嶗崂嶠峤嶢峣嶧峄嶨峃嶮崄嶸嵘嶺岭嶼屿嶽岳巋岿巌岩巒峦巔巅巖岩巘𪩘巣巢巰巯巹卺巻卷帥帅師师帯带帰归帳帐帶带幀帧幃帏幇帮幓㡎幗帼幘帻幟帜幣币幫帮幬帱幷并幹干幾几庁厅広广庫库廁厕廂厢廃废廄厩廈厦廎庼廐厩廕荫廚厨廝厮廞𫷷廟庙廠厂廡庑廢废廣广廩廪廬庐廳厅廻回弐贰弒弑弔吊弳弪張张強强弾弹彄𫸩彆别彈弹彊强彌弥彎弯彔录彙汇彠彟彥彦彫雕彲彨彿佛後后徑径従从從从徠徕復复徳德徴征徵征徹彻応应恆恒恥耻恵惠悅悦悞悮悩恼悪恶悵怅悶闷悽凄惡恶惱恼惲恽惻恻愛爱愜惬愨悫愴怆愷恺愼慎愾忾慄栗態态慍愠慘惨慚惭慟恸慣惯慤悫慪怄慫怂慮虑慳悭慶庆慺㥪慼戚慾欲憂忧憊惫憐怜憑凭憒愦憖慭憚惮憤愤憫悯憮怃憲宪憶忆懇恳應应懌怿懍懔懐怀懞蒙懟怼懣懑懤㤽懨恹懲惩懶懒懷怀懸悬懺忏懼惧懽欢懾慑戀恋戇戆戔戋戦战戧戗戩戬戯戏戰战戱戏戲戏戶户戸户戻戾払拂扞捍抜拔択择拋抛拚拼拝拜拠据拡扩挙举挩捝挱挲挾挟挿插捜搜捨舍捫扪捱挨捲卷掃扫掄抡掆㧏掗挜掙挣掛挂採采掲揭掻搔揀拣揚扬換换揮挥揯搄揺摇損损搖摇搗捣搧扇搵揾搶抢搾榨摂摄摑掴摜掼摟搂摯挚摳抠摶抟摺折摻掺撃击撈捞撏挦撐撑撓挠撝㧑撟挢撣掸撥拨撫抚撲扑撳揿撹搅撻挞撾挝撿捡擁拥擄掳擇择擊击擋挡擓㧟擔担據据擠挤擡抬擣捣擧举擬拟擯摈擰拧擱搁擲掷擴扩擷撷擺摆擻擞擼撸擽㧰擾扰攄摅攆撵攏拢攔拦攖撄攙搀攛撺攜携攝摄攢攒攣挛攤摊攪搅攬揽敍叙敎教敓敚敗败敘叙敵敌數数斂敛斃毙斆敩斉齐斎斋斕斓斬斩斷断於于旂旗旣既昇升時时晄晃晉晋晛𬀪晝昼晩晚暁晓暈晕暉晖暐𬀩暘旸暢畅暦历暫暂曁暨曄晔曆历曇昙曉晓曏向曖暧曠旷曥𣆐曨昽曬晒書书曽曾會会朥𦛨朧胧朮术東东枴拐柵栅柺拐査查栄荣桜樱桟栈桱𣐕桿杆梔栀梘枧梜𬂩條条梟枭梲棁棄弃棊棋棖枨棗枣棟栋棡㭎棧栈棲栖棶梾椏桠検检椲㭏楊杨楓枫楕椭楡榆楨桢業业極极楽乐榘矩榦干榪杩榮荣榲榅榿桤構构槍枪槓杠様样槤梿槧椠槨椁槪概槮椮槳桨槶椢槼椝樁桩樂乐樅枞樑梁樓楼標标樞枢樢㭤樣样樧榝権权樫㭴樳桪樸朴樹树樺桦樿椫橈桡橋桥機机橢椭橫横橯𣓿檁檩檉柽檔档檜桧檟槚檢检檣樯檮梼檯台檳槟檸柠檻槛櫃柜櫍𬃊櫓橹櫚榈櫛栉櫝椟櫞橼櫟栎櫥橱櫧槠櫨栌櫪枥櫫橥櫬榇櫱蘖櫳栊櫸榉櫻樱欄栏欅榉權权欏椤欒栾欓𣗋欖榄欝郁欞棂欽钦歎叹歐欧歓欢歟欤歡欢歩步歯齿歲岁歳岁歴历歷历歸归歿殁殘残殞殒殤殇殨㱮殫殚殭僵殮殓殯殡殰㱩殲歼殺杀殻壳殼壳毀毁毆殴毎每毘毗毿毵氂牦氈毡氌氇気气氣气氫氢氬氩氳氲氷冰氾泛汎泛汙污汚污決决沒没沖冲沢泽況况泝溯洩泄洶汹浄净浜滨浹浃浿𬇙涇泾涗涚涙泪涜渎涼凉淒凄淚泪淥渌淨净淩凌淪沦淵渊淶涞淺浅渇渴済济渉涉渋涩渓溪渙涣減减渢沨渦涡測测渾浑湊凑湋𣲗湞浈湧涌湯汤満满溈沩溌泼準准溝沟溫温溮浉溳涢溼湿滄沧滅灭滌涤滎荥滙汇滝泷滬沪滯滞滲渗滷卤滸浒滻浐滾滚滿满漁渔漊溇漍𬇹漚沤漢汉漣涟漬渍漲涨漵溆漸渐漿浆潁颍潅灌潑泼潔洁潕𣲘潙沩潚㴋潛潜潤润潯浔潰溃潷滗潿涠澀涩澁涩澆浇澇涝澐沄澗涧澠渑澤泽澦滪澩泶澫𬇕澮浍澱淀澾㳠濁浊濃浓濄㳡濆𣸣濕湿濘泞濚溁濛蒙濜浕濟济濤涛濧㳔濫滥濰潍濱滨濺溅濼泺濾滤瀂澛瀅滢瀆渎瀇㲿瀉泻瀋沈瀏浏瀕濒瀘泸瀝沥瀟潇瀠潆瀦潴瀧泷瀨濑瀬濑瀰弥瀲潋瀾澜灃沣灄滠灑洒灒𪷽灕漓灘滩灙𣺼灝灏灡㳕灣湾灤滦灧滟灩滟災灾為为烏乌烴烃焔焰無无焼烧煉炼煒炜煙烟煢茕煥焕煩烦煬炀煱㶽熅煴熒荧熗炝熰𬉼熱热熲颎熾炽燀𬊤燁烨燈灯燉炖燐磷燒烧燖𬊈燙烫燜焖營营燦灿燬毁燭烛燴烩燶㶶燻熏燼烬燾焘燿耀爍烁爐炉爛烂爭争爲为爺爷爾尔牀床牆墙牘牍牴抵牽牵犖荦犛牦犠牺犢犊犧牺狀状狹狭狽狈猙狰猟猎猶犹猻狲獁犸獃呆獄狱獅狮獎奖獣兽獨独獪狯獫猃獮狝獰狞獱㺍獲获獵猎獷犷獸兽獺獭獻献獼猕玀猡現现琱雕琺珐琿珲瑋玮瑒玚瑠琉瑣琐瑤瑶瑩莹瑪玛瑲玱璉琏璊𫞩璕𬍤璗𬍡璡琎璣玑璦瑷璫珰璯㻅環环璵玙璸瑸璽玺璿璇瓅𬍛瓊琼瓏珑瓔璎瓚瓒瓛𤩽甁瓶甌瓯甕瓮產产産产畝亩畢毕畫画異异畳叠畵画當当疇畴疊叠疎疏痙痉痠酸痩瘦痺痹痾疴瘂痖瘋疯瘍疡瘓痪瘞瘗瘡疮瘧疟瘮瘆瘲疭瘺瘘瘻瘘療疗癆痨癇痫癉瘅癒愈癘疠癟瘪癡痴癢痒癤疖癥症癧疬癩癞癬癣癭瘿癮瘾癰痈癱瘫癲癫発发發发皁皂皐皋皚皑皰疱皸皲皺皱盃杯盜盗盞盏盡尽監监盤盘盧卢盪荡県县眞真眥眦眾众睍𪾢睏困睜睁睞睐瞘眍瞜䁖瞞瞒瞶瞆瞼睑矇蒙矓眬矚瞩矯矫砕碎砲炮砿矿硃朱硏研硜硁硤硖硨砗硯砚碁棋碕埼碩硕碭砀碸砜確确碼码碽䂵磑硙磚砖磠硵磣碜磧碛磯矶磽硗磾䃅礄硚礎础礐𬒈礙碍礦矿礪砺礫砾礬矾礱砻祕秘祿禄禍祸禎祯禕祎禡祃禦御禪禅禮礼禰祢禱祷禿秃秈籼稅税稈秆稏䅉稜棱稟禀種种稱称稲稻穀谷穂穗穇䅟穌稣積积穎颖穏稳穠秾穡穑穢秽穣穰穩稳穫获穭穞窓窗窩窝窪洼窮穷窯窑窵窎窶窭窺窥竃灶竄窜竅窍竇窦竈灶竊窃竜龙竝并竪竖競竞筆笔筍笋筧笕筴䇲箇个箋笺箏筝箚札節节範范築筑篋箧篔筼篠筿篢𬕂篤笃篩筛篭笼篳筚篸𥮾簀箦簍篓簑蓑簒篡簞箪簡简簣篑簫箫簹筜簽签簾帘籃篮籅𥫣籌筹籔䉤籙箓籛篯籜箨籟籁籠笼籤签籩笾籪簖籬篱籮箩籲吁粋粹粛肃粧妆粵粤糉粽糝糁糞粪糧粮糰团糲粝糴籴糶粜糸丝糹纟糾纠紀纪紂纣紃𬘓約约紅红紆纡紇纥紈纨紉纫紋纹納纳紐纽紓纾純纯紕纰紖纼紗纱紘纮紙纸級级紛纷紜纭紝纴紞𬘘紡纺紬䌷紮扎細细紱绂紲绁紳绅紵纻紹绍紺绀紼绋紿绐絀绌終终絃弦組组絅䌹絆绊経经絎绗結结絕绝絛绦絝绔絞绞絡络絢绚給给絨绒絪𬘡絰绖統统絲丝絳绛絵绘絶绝絹绢絺𫄨綁绑綃绡綄𬘫綆绠綈绨綉绣綌绤綎𬘩綏绥綐䌼綑捆經经綖𫄧継继続续綜综綝𬘭綞缍綠绿綡𫟅綢绸綣绻綧𬘯綪𬘬綫线綬绶維维綯绹綰绾綱纲網网綳绷綴缀綵彩綸纶綹绺綺绮綻绽綽绰綾绫綿绵緄绲緇缁緊紧緋绯総总緑绿緒绪緓绬緔绱緖绪緗缃緘缄緙缂線线緝缉緞缎締缔緡缗緣缘緦缌編编緩缓緬缅緯纬緱缑緲缈練练緶缏緹缇緻致緼缊縁缘縄绳縈萦縉缙縊缢縋缒縐绉縑缣縕缊縗缞縛缚縝缜縞缟縟缛縣县縦纵縧绦縫缝縭缡縮缩縯𬙂縱纵縲缧縳䌸縴纤縵缦縶絷縷缕縹缥總总績绩繃绷繅缫繆缪繊纤繋系繍绣繒缯織织繕缮繚缭繞绕繡绣繢缋繩绳繪绘繫系繭茧繮缰繯缳繰缲繳缴繶𫄷繸䍁繹绎繻𦈡繼继繽缤繾缱繿䍀纁𫄸纆𬙊纇颣纈缬纊纩續续纍累纏缠纓缨纔才纕𬙋纖纤纘缵纜缆缽钵罃䓨罈坛罌罂罎坛罰罚罵骂罷罢羅罗羆罴羈羁羋芈羣群羥羟羨羡義义羶膻習习翫玩翬翚翹翘翽翙耬耧耮耢聖圣聞闻聡聪聯联聰聪聲声聳耸聴听聵聩聶聂職职聹聍聽听聾聋肅肃脅胁脇胁脈脉脛胫脣唇脩修脫脱脳脑脹胀腎肾腖胨腡脶腦脑腫肿腳脚腸肠膃腽膕腘膚肤膞䏝膠胶膢𦝼膩腻膽胆膾脍膿脓臈腊臉脸臍脐臏膑臓脏臘腊臚胪臟脏臠脔臢臜臥卧臨临臺台與与興兴舉举舊旧舎舍舖铺舗铺舘馆艙舱艤舣艦舰艫舻艱艰艶艳艷艳芸艺芻刍苧苎苺莓茘荔茲兹荊荆荘庄莊庄莖茎莢荚莧苋菓果菫堇華华菴庵菸烟萇苌萊莱萠萌萬万萴荝萵莴葉叶葒荭葢盖葤荮葦苇葯药葷荤蒍𫇭蒐搜蒓莼蒔莳蒕蒀蒞莅蒼苍蓀荪蓆席蓋盖蓮莲蓯苁蓴莼蓽荜蔄𬜬蔔卜蔘参蔞蒌蔣蒋蔥葱蔦茑蔭荫蔯𫈟蔵藏蔿𫇭蕁荨蕆蒇蕋蕊蕎荞蕒荬蕓艺蕕莸蕘荛蕢蒉蕩荡蕪芜蕭萧蕷蓣薀蕰薈荟薊蓟薌芗薑姜薔蔷薘荙薟莶薦荐薩萨薫薰薬药薴苎薵䓓薹苔薺荠藍蓝藎荩藝艺藥药藪薮藭䓖藴蕴藶苈藹蔼藺蔺蘀萚蘂蕊蘄蕲蘆芦蘇苏蘊蕴蘋苹蘚藓蘞蔹蘟𦻕蘢茏蘭兰蘺蓠蘿萝虆蔂虉𬟁處处虛虚虜虏號号虧亏虯虬蛍萤蛺蛱蛻蜕蜆蚬蝀𬟽蝋蜡蝕蚀蝟猬蝦虾蝨虱蝸蜗蝿蝇螄蛳螞蚂螢萤螮䗖螻蝼螿螀蟄蛰蟈蝈蟎螨蟣虮蟬蝉蟯蛲蟲虫蟳𫊻蟶蛏蟻蚁蠁蚃蠅蝇蠆虿蠍蝎蠏蟹蠐蛴蠑蝾蠔蚝蠟蜡蠣蛎蠨蟏蠱蛊蠶蚕蠻蛮衆众衊蔑術术衕同衚胡衛卫衝冲衞卫袞衮袷夹裊袅裏里補补裝装裡里製制複复褌裈褘袆褲裤褳裢褸褛褻亵襀𫌀襃褒襇裥襉裥襏袯襖袄襝裣襠裆襤褴襪袜襬摆襯衬襲袭襴襕覇霸覈核覊羁見见覎觃規规覓觅視视覘觇覚觉覡觋覥觍覦觎覧览親亲覬觊覯觏覲觐観观覷觑覺觉覽览覿觌觀观觴觞觶觯觸触訁讠訂订訃讣計计訊讯訌讧討讨訏𬣙訐讦訒讱訓训訕讪訖讫託托記记訛讹訝讶訟讼訢䜣訣诀訥讷訩讻訪访設设許许訳译訴诉訶诃診诊註注証证詀𧮪詁诂詆诋詎讵詐诈詒诒詔诏評评詖诐詗诇詘诎詛诅詝𬣞詞词詠咏詡诩詢询詣诣試试詩诗詪𬣳詫诧詬诟詭诡詮诠詰诘話话該该詳详詵诜詷𫍣詼诙詿诖誄诔誅诛誆诓誇夸誌志認认誑诳誒诶誕诞誘诱誚诮語语誠诚誡诫誣诬誤误誥诰誦诵誨诲說说説说読读誰谁課课誶谇誹诽誼谊誾訚調调諂谄諄谆談谈諉诿請请諌谏諍诤諏诹諑诼諒谅諓𬣡論论諗谂諛谀諜谍諝谞諞谝諟𬤊諡谥諢诨諤谔諦谛諧谐諫谏諭谕諮咨諱讳諲𬤇諳谙諴𫍯諶谌諷讽諸诸諺谚諼谖諾诺謀谋謁谒謂谓謄誊謅诌謊谎謎谜謏𫍲謐谧謔谑謖谡謗谤謙谦謚谥講讲謝谢謠谣謡谣謨谟謫谪謬谬謭谫謳讴謹谨謾谩譁哗證证譎谲譏讥譓𬤝譖谮識识譙谯譚谭譜谱譞𫍽譟噪譫谵譭毁譯译議议譲让譴谴護护譸诪譽誉譾谫讀读讃赞讅谉變变讋詟讌䜩讎雠讒谗讓让讕谰讖谶讚赞讜谠讞谳谿溪豈岂豊丰豎竖豐丰豔艳豬猪豶豮貍狸貓猫貙䝙貝贝貞贞貟贠負负財财貢贡貧贫貨货販贩貪贪貫贯責责貯贮貰贳貲赀貳贰貴贵貶贬買买貸贷貺贶費费貼贴貽贻貿贸賀贺賁贲賂赂賃赁賄贿賅赅資资賈贾賊贼賎贱賑赈賒赊賓宾賕赇賙赒賚赉賛赞賜赐賞赏賠赔賡赓賢贤賣卖賤贱賦赋賧赕質质賫赍賬账賭赌賰䞐賴赖賵赗賺赚賻赙購购賽赛賾赜贄贽贅赘贇赟贈赠贊赞贋赝贍赡贏赢贐赆贓赃贔赑贖赎贗赝贛赣贜赃赬赪趕赶趙赵趨趋趲趱跡迹踐践踰逾踴踊蹌跄蹕跸蹟迹蹠跖蹣蹒蹤踪蹺跷躂跶躉趸躊踌躋跻躍跃躎䟢躑踯躒跞躓踬躕蹰躚跹躡蹑躥蹿躦躜躪躏躱躲軀躯車车軋轧軌轨軍军軏𫐄軑轪軒轩軔轫軛轭軝𬨂軟软転转軤轷軫轸軲轱軸轴軹轵軺轺軻轲軼轶軽轻軾轼較较輄𨐈輅辂輇辁輈辀載载輊轾輋𪨶輌辆輒辄輓挽輔辅輕轻輗𫐐輛辆輜辎輝辉輞辋輟辍輥辊輦辇輩辈輪轮輬辌輮𫐓輯辑輳辏輶𬨎輸输輻辐輼辒輾辗輿舆轀辒轂毂轄辖轅辕轆辘轉转轍辙轎轿轔辚轟轰轡辔轢轹轤轳辦办辭辞辮辫辯辩農农辺边迴回逓递逕径這这連连週周進进遅迟遊游運运過过達达違违遙遥遜逊遞递遠远遡溯適适遲迟遶绕遷迁選选遺遗遼辽邁迈還还邇迩邊边邏逻邐逦郞郎郟郏郵邮郷乡鄆郓鄉乡鄒邹鄔邬鄕乡鄖郧鄧邓鄩𬩽鄭郑鄰邻鄲郸鄳𫑡鄴邺鄶郐鄺邝酇酂酈郦酔醉醃腌醖酝醗酦醜丑醞酝醟蒏醣糖醤酱醫医醬酱醱酦醲𬪩醸酿釀酿釁衅釃酾釅酽釈释釋释釐厘釒钅釓钆釔钇釕钌釗钊釘钉釙钋針针釣钓釤钐釦扣釧钏釩钒釴𬬩釵钗釷钍釹钕釺钎釾䥺釿𬬱鈀钯鈁钫鈃钘鈄钭鈅钥鈇𫓧鈈钚鈉钠鈍钝鈎钩鈐钤鈑钣鈒钑鈔钞鈕钮鈞钧鈡钟鈣钙鈥钬鈦钛鈧钪鈮铌鈰铈鈳钶鈴铃鈷钴鈸钹鈹铍鈺钰鈽钸鈾铀鈿钿鉀钾鉄铁鉅巨鉆钻鉈铊鉉铉鉊𬬿鉋铇鉍铋鉑铂鉕钷鉗钳鉚铆鉛铅鉝𫟷鉞钺鉢钵鉤钩鉥𬬸鉦钲鉧𬭁鉬钼鉭钽鉮𬬹鉱矿鉳锫鉶铏鉷𫟹鉸铰鉺铒鉻铬鉿铪銀银銃铳銅铜銈𫓯銍铚銑铣銓铨銖铢銘铭銚铫銛铦銜衔銠铑銣铷銥铱銦铟銨铵銩铥銪铕銫铯銬铐銭钱銱铞銳锐銶𨱇銷销銹锈銻锑銼锉鋁铝鋃锒鋅锌鋇钡鋌铤鋏铗鋐𬭎鋒锋鋗𫓶鋙铻鋝锊鋟锓鋣铘鋤锄鋥锃鋦锔鋨锇鋩铓鋪铺鋭锐鋮铖鋯锆鋰锂鋱铽鋳铸鋶锍鋸锯鋹𬬮鋼钢錀𬬭錁锞錄录錆锖錇锫錈锩錏铔錐锥錒锕錕锟錘锤錙锱錚铮錛锛錞𬭚錟锬錠锭錡锜錢钱錤𫓹錦锦錨锚錩锠錫锡錬炼錮锢錯错録录錳锰錶表錸铼錼镎鍀锝鍁锨鍃锪鍅钫鍆钔鍇锴鍈锳鍊炼鍋锅鍍镀鍔锷鍘铡鍚钖鍛锻鍠锽鍤锸鍥锲鍩锘鍬锹鍭𬭤鍰锾鍵键鍶锶鍺锗鍼针鍾钟鎂镁鎄锿鎇镅鎊镑鎌镰鎓𬭩鎔镕鎖锁鎘镉鎚锤鎛镈鎝𨱏鎡镃鎢钨鎣蓥鎦镏鎧铠鎩铩鎪锼鎬镐鎭镇鎮镇鎰镒鎲镋鎳镍鎵镓鎶鿔鎸镌鎿镎鏃镞鏇旋鏈链鏌镆鏍镙鏏𬭬鏐镠鏑镝鏗铿鏘锵鏜镗鏝镘鏞镛鏟铲鏡镜鏢镖鏤镂鏨錾鏰镚鏵铧鏷镤鏹镪鏺䥽鏻𬭸鏽锈鐃铙鐄𨱑鐇𫔍鐋铴鐍𫔎鐏𨱔鐐镣鐒铹鐓镦鐔镡鐘钟鐙镫鐝镢鐠镨鐥䦅鐦锎鐧锏鐨镄鐩𬭼鐫镌鐮镰鐯䦃鐲镯鐳镭鐵铁鐶镮鐸铎鐺铛鐽𫟼鐿镱鑄铸鑊镬鑌镔鑑鉴鑒鉴鑔镲鑕锧鑚钻鑛矿鑞镴鑠铄鑣镳鑥镥鑪𬬻鑭镧鑰钥鑱镵鑲镶鑷镊鑹镩鑼锣鑽钻鑾銮鑿凿钁镢钂镋長长門门閂闩閃闪閆闫閈闬閉闭開开閌闶閎闳閏闰閑闲閒闲間间閔闵閘闸閡阂関关閣阁閤合閥阀閨闺閩闽閫阃閬阆閭闾閱阅閲阅閶阊閹阉閻阎閼阏閽阍閾阈閿阌闃阒闆板闇暗闈闱闉𬮱闊阔闋阕闌阑闍阇闐阗闑𫔶闒阘闓闿闔阖闕阙闖闯闘斗關关闞阚闠阓闡阐闢辟闤阛闥闼陘陉陝陕陞升陣阵陥陷陰阴陳陈陸陆険险陽阳隉陧隊队階阶隑𬮿隕陨際际隠隐隣邻隤𬯎隨随險险隮𬯀隯陦隱隐隴陇隷隶隸隶隻只雋隽雑杂雖虽雙双雛雏雜杂雞鸡離离難难雲云電电霊灵霑沾霢霡霧雾霽霁靂雳靄霭靆叇靈灵靉叆靚靓靜静靝靔靦腼靨靥靭韧鞏巩鞝绱鞦秋鞽鞒韁缰韃鞑韆千韉鞯韋韦韌韧韍韨韓韩韙韪韜韬韝鞲韞韫韮韭韻韵響响頁页頂顶頃顷項项順顺頇顸須须頊顼頌颂頍𫠆頎颀頏颃預预頑顽頒颁頓顿頔𬱖頗颇領领頚颈頜颌頠𬱟頡颉頤颐頦颏頫𫖯頬颊頭头頮颒頰颊頲颋頴颖頵𫖳頷颔頸颈頹颓頻频頼赖頽颓顆颗題题額额顎颚顏颜顒颙顓颛顔颜顕显顗𫖮願愿顙颡顚颠顛颠類类顢颟顥颢顧顾顫颤顬颥顯显顰颦顱颅顳颞顴颧風风颭飐颮飑颯飒颱台颳刮颶飓颸飔颺飏颻飖颼飕飀飗飄飘飆飙飈飚飛飞飜翻飠饣飢饥飣饤飥饦飩饨飪饪飫饫飭饬飮饮飯饭飱飧飲饮飴饴飼饲飽饱飾饰飿饳餃饺餄饸餅饼餈糍餉饷養养餌饵餎饹餏饻餑饽餒馁餓饿餕馂餖饾餗𫗧餘余餚肴餛馄餜馃餞饯餠饼餡馅館馆餬糊餱糇餳饧餵喂餶馉餷馇餸𩠌餺馎餼饩餾馏餿馊饁馌饃馍饅馒饈馐饉馑饊馓饋馈饌馔饑饥饒饶饗飨饘𫗴饜餍饞馋饢馕馬马馭驭馮冯馱驮馳驰馴驯馹驲馼𫘜駁驳駃𫘝駄驮駅驿駆驱駈驱駉𬳶駐驻駑驽駒驹駓𬳵駔驵駕驾駘骀駙驸駛驶駝驼駟驷駡骂駢骈駪𬳽駭骇駰骃駱骆駸骎駼𬳿駿骏騁骋騂骍騄𫘧騅骓騊𫘦騌骔騍骒騎骑騏骐騑𬴂騒骚験验騖骛騙骗騞𬴃騠𫘨騤骙騧䯄騫骞騭骘騮骝騰腾騱𫘬騵𫘪騶驺騷骚騸骟騾骡驀蓦驁骜驂骖驃骠驄骢驅驱驊骅驌骕驍骁驎𬴊驏骣驕骄驗验驚惊驛驿驟骤驢驴驤骧驥骥驦骦驪骊驫骉骯肮髄髓髏髅髒脏體体髕髌髖髋髪发髮发鬆松鬍胡鬚须鬢鬓鬥斗鬧闹鬨哄鬩阋鬪斗鬭斗鬮阄鬱郁鬹鬶魎魉魘魇魚鱼魛鱽魟𫚉魢鱾魨鲀魯鲁魴鲂魷鱿魺鲄鮀𬶍鮁鲅鮃鲆鮆𫚖鮈𬶋鮊鲌鮋鲉鮍鲏鮎鲇鮐鲐鮑鲍鮒鲋鮓鲊鮚鲒鮜鲘鮝鲞鮞鲕鮟𩽾鮠𬶏鮡𬶐鮣䲟鮦鲖鮪鲔鮫鲛鮭鲑鮮鲜鮳鲓鮶鲪鮸𩾃鮺鲝鯀鲧鯁鲠鯇鲩鯉鲤鯊鲨鯒鲬鯔鲻鯕鲯鯖鲭鯗鲞鯛鲷鯝鲴鯡鲱鯢鲵鯤鲲鯧鲳鯨鲸鯪鲮鯫鲰鯰鲶鯴鲺鯵鲹鯷鳀鯻𬶟鯽鲫鯿鳊鰁鳈鰂鲗鰃鳂鰆䲠鰈鲽鰉鳇鰊𬶠鰌䲡鰍鳅鰏鲾鰐鳄鰒鳆鰓鳃鰛鳁鰜鳒鰟鳑鰠鳋鰣鲥鰤𫚕鰥鳏鰧䲢鰨鳎鰩鳐鰭鳍鰮鳁鰱鲢鰲鳌鰳鳓鰵鳘鰶𬶭鰷鲦鰹鲣鰺鲹鰻鳗鰼鳛鰾鳔鱀𬶨鱂鳉鱅鳙鱇𩾌鱈鳕鱉鳖鱒鳟鱔鳝鱖鳜鱗鳞鱘鲟鱚𬶮鱝鲼鱟鲎鱠鲙鱣鳣鱤鳡鱧鳢鱨鲿鱭鲚鱯鳠鱲𫚭鱷鳄鱸鲈鱺鲡鳥鸟鳧凫鳩鸠鳬凫鳲鸤鳳凤鳴鸣鳶鸢鳾䴓鴆鸩鴇鸨鴉鸦鴎鸥鴒鸰鴕鸵鴛鸳鴝鸲鴞鸮鴟鸱鴣鸪鴦鸯鴨鸭鴬莺鴯鸸鴰鸹鴴鸻鴷䴕鴻鸿鴿鸽鵁䴔鵂鸺鵃鸼鵏𬷕鵐鹀鵑鹃鵒鹆鵓鹁鵜鹈鵝鹅鵞鹅鵟𫛭鵠鹄鵡鹉鵪鹌鵬鹏鵮鹐鵯鹎鵰雕鵲鹊鵷鹓鵾鹍鶄䴖鶇鸫鶉鹑鶊鹒鶏鸡鶓鹋鶖鹙鶘鹕鶚鹗鶠𬸘鶡鹖鶥鹛鶩鹜鶪䴗鶬鸧鶯莺鶱𬸣鶲鹟鶴鹤鶹鹠鶺鹡鶻鹘鶼鹣鶿鹚鷀鹚鷁鹢鷂鹞鷄鸡鷉䴘鷊鹝鷓鹧鷖鹥鷗鸥鷙鸷鷚鹨鷟𬸦鷥鸶鷦鹪鷫鹔鷭𬸪鷯鹩鷲鹫鷳鹇鷴鹇鷸鹬鷹鹰鷺鹭鷽鸴鸂㶉鸇鹯鸊䴙鸌鹱鸏鹲鸑𬸚鸕鸬鸘鹴鸚鹦鸛鹳鸝鹂鸞鸾鹵卤鹸碱鹹咸鹺鹾鹼碱鹽盐麗丽麥麦麩麸麪面麫面麬𤿲麯曲麳𪎌麴曲麵面麺面麼么麽么黃黄黌黉黒黑黙默點点黨党黲黪黴霉黶黡黷黩黽黾黿鼋鼂鼌鼈鳖鼉鼍鼕冬鼴鼹齊齐齋斋齎赍齏齑齒齿齔龀齕龁齗龂齘𬹼齙龅齜龇齟龃齠龆齡龄齢龄齣出齦龈齧啮齪龊齬龉齮𬺈齯𫠜齲龋齶腭齷龌齼𬺓龍龙龎厐龐庞龑䶮龔龚龕龛龜龟鿁䜤鿓鿒豈岂更更車车賈贾滑滑串串句句龜龟龜龟契契金金喇喇奈奈懶懒癩癞羅罗蘿萝螺螺裸裸邏逻樂乐洛洛烙烙珞珞落落酪酪駱骆亂乱卵卵欄栏爛烂蘭兰鸞鸾嵐岚濫滥藍蓝襤褴拉拉臘腊蠟蜡廊廊朗朗浪浪狼狼郎郎來来冷冷勞劳擄掳櫓橹爐炉盧卢老老蘆芦虜虏路路露露魯鲁鷺鹭碌碌祿禄綠绿菉菉錄录鹿鹿論论壟垄弄弄籠笼聾聋牢牢磊磊賂赂雷雷壘垒屢屡樓楼淚泪漏漏累累縷缕陋陋勒勒肋肋凜凛凌凌稜棱綾绫菱菱陵陵讀读拏拏樂乐諾诺丹丹寧宁怒怒率率異异北北磻磻便便復复不不泌泌數数索索參参塞塞省省葉叶說说殺杀辰辰沈沈拾拾若若掠掠略略亮亮兩两凉凉梁梁糧粮良良諒谅量量勵励呂吕女女廬庐旅旅濾滤礪砺閭闾驪骊麗丽黎黎力力曆历歷历轢轹年年憐怜戀恋撚撚漣涟煉炼璉琏秊秊練练聯联輦辇蓮莲連连鍊炼列列劣劣咽咽烈烈裂裂說说廉廉念念捻捻殮殓簾帘獵猎令令囹囹寧宁嶺岭怜怜玲玲瑩莹羚羚聆聆鈴铃零零靈灵領领例例禮礼醴醴隸隶惡恶了了僚僚寮寮尿尿料料樂乐燎燎療疗蓼蓼遼辽龍龙暈晕阮阮劉刘杻杻柳柳流流溜溜琉琉留留硫硫紐纽類类六六戮戮陸陆倫伦崙仑淪沦輪轮律律慄栗栗栗率率隆隆利利吏吏履履易易李李梨梨泥泥理理痢痢罹罹裏里裡里里里離离匿匿溺溺吝吝燐磷璘璘藺蔺隣邻鱗鳞麟麟林林淋淋臨临立立笠笠粒粒狀状炙炙識识什什茶茶刺刺切切度度拓拓糖糖宅宅洞洞暴暴輻辐行行降降見见廓廓兀兀嗀嗀塚冢晴晴凞凞猪猪益益礼礼神神祥祥福福靖靖精精羽羽蘒蘒諸诸逸逸都都飯饭飼饲館馆鶴鹤郞郎隷隶侮侮僧僧免免勉勉勤勤卑卑喝喝嘆叹器器塀塀墨墨層层屮屮悔悔慨慨憎憎懲惩敏敏既既暑暑梅梅海海渚渚漢汉煮煮爫爫琢琢碑碑社社祉祉祈祈祐祐祖祖祝祝禍祸禎祯穀谷突突節节練练縉缙繁繁署署者者臭臭艹艹艹艹著著褐褐視视謁谒謹谨賓宾贈赠辶辶逸逸難难響响頻频恵惠𤋮𤋮舘馆並并况况全全侀侀充充冀冀勇勇勺勺喝喝啕啕喙喙嗢嗢塚冢墳坟奄奄奔奔婢婢嬨嬨廒廒廙廙彩彩徭徭惘惘慎慎愈愈憎憎慠慠懲惩戴戴揄揄搜搜摒摒敖敖晴晴朗朗望望杖杖歹歹殺杀流流滛滛滋滋漢汉瀞瀞煮煮瞧瞧爵爵犯犯猪猪瑱瑱甆甆画画瘝瘝瘟瘟益益盛盛直直睊睊着着磌磌窱窱節节类类絛绦練练缾缾者者荒荒華华蝹蝹襁襁覆覆視视調调諸诸請请謁谒諾诺諭谕謹谨變变贈赠輸输遲迟醙醙鉶铏陼陼難难靖靖韛韛響响頋頋頻频鬒鬒龜龟𢡊𢡊𢡄𢡄𣏕𣏕㮝㮝䀘䀘䀹䀹𥉉𥉉𥳐𥳐𧻓𧻓齃齃龎厐𠁞𠀾𠗣㓆𠮟叱𡃕𠴛𡅏𠲥𡑍𫭼𡑭𡋗𡓾𡋀𡔖𡍣𡞵㛟𡠹㛿𡢃㛠𡮉𡭜𡮣𡭬𡳳𡳃𡻕岁𡾱㟜𢣚𢘝𢶫𢫞𢹿𢬦𣈶暅𣙎㭣𣞻𣘓𣠩𣞎𣠲𣑶𣯶毶𣾷㳢𤁣𣺽𤅶𣷷𤓩𤊰𤪺㻘𤫩㻏𤳸𤳄𥊝𥅿𥌃𥅘𥕥𥐰𥖅𥐯𥗽𬒗𥢢䅪𥸠𥮋𥼽𥹥𦘧𡳒𦣎𦟗𦪙䑽𧜗䘞𧜵䙊𧝞䘛𧟀𧝧𧩙䜥𧵳䞌𧶧䞎𨊰䢀𨊸䢁𨋢䢂𨤻𨤰𨦫䦀𨧀𬭊𨧜䦁𨨏𬭛𨭆𬭶𨭎𬭳𨯅䥿𩞯䭪𩠴𩠠𩣑䯃𩶘䲞𰻞𰻝';
  const SHINJITAI_MAP_PAIRS = '両两並并乗乘亀龟亜亚仏佛仮假伝传併并価价侭尽倣仿値值倶俱倹俭偽伪兎兔児儿円圆冨富処处剣剑剤剂剰剩労劳効效勅敕勧劝勲勋単单厠厕厳严収收叡睿呉吴呑吞呪咒唖哑喩喻営营噛啮嚢囊団团囲围図图圏圈圧压埜野塁垒塩盐増增壊坏壌壤壱壹売卖壷壶変变奨奖妬妒姉姊姫姬娯娱嬢娘実实寛宽対对専专尭尧嶋岛巌岩巣巢巻卷帯带帰归庁厅広广廃废廻回弐贰弾弹従从徳德徴征応应恵惠悩恼悪恶懐怀戦战戯戏戸户戻戾払拂抜拔択择拝拜拠据拡扩挙举挿插捜搜掲揭掻搔揺摇搾榨摂摄撃击撹搅斉齐斎斋晩晚暁晓暦历曽曾査查栄荣桜樱桟栈検检楕椭楡榆楽乐様样権权欝郁歓欢歩步歯齿歳岁歴历殻壳毎每毘毗気气氷冰汚污沢泽浄净浜滨涙泪涜渎渇渴済济渉涉渋涩渓溪満满溌泼滝泷潅灌瀬濑為为焔焰焼烧燐磷燿耀犠牺猟猎獣兽瑠琉産产畳叠疎疏痩瘦痺痹発发皐皋県县砕碎砲炮砿矿碁棋稜棱稲稻穂穗穏稳穣穰窓窗竃灶竜龙篭笼簒篡粋粹粛肃粧妆糸丝経经絵绘絶绝継继続续総总緑绿緒绪縁缘縄绳縦纵繊纤繋系繍绣聡聪聴听脇胁脳脑臓脏舎舍舗铺艶艳芸艺苺莓茘荔荘庄菓果菫堇蔵藏薫薰薬药蛍萤蝋蜡蝿蝇衛卫覇霸覚觉覧览観观訳译証证説说読读諌谏謡谣譲让讃赞豊丰賎贱賛赞贋赝躱躲転转軽轻輌辆辺边逓递遅迟郷乡酔醉醗酦醤酱醸酿釈释鉄铁鉱矿銭钱鋭锐鋳铸錬炼録录鎮镇関关閲阅闘斗陥陷険险隠隐隣邻隷隶雑杂霊灵靭韧韮韭頚颈頬颊頴颖頼赖顔颜顕显餅饼駄驮駅驿駆驱駈驱騒骚験验髄髓髪发鯵鲹鴎鸥鴬莺鶏鸡鹸碱麺面黒黑黙默齢龄𠮟叱';
  // High-precision Japanese phrase/context disambiguation pairs sorted longest-first
  const PHRASE_ENTRIES = [["スチール缶","スチール罐"],["アルミ缶","アルミ罐"],["ドラム缶","ドラム罐"],["欧州連合","欧洲联盟"],["完全無欠","完全无缺"],["国際連盟","国际联盟"],["安全弁","安全瓣"],["一斗缶","一斗罐"],["飲料缶","饮料罐"],["開閉弁","开闭瓣"],["缶切り","罐切り"],["缶入り","罐入り"],["逆止弁","逆止瓣"],["吸気弁","吸气瓣"],["空き缶","空き罐"],["心臓弁","心脏瓣"],["制御弁","控制瓣"],["調整弁","调整瓣"],["電磁弁","电磁瓣"],["排気弁","排气瓣"],["不可欠","不可缺"],["弁護士","辩护士"],["花弁","花瓣"],["活発","活泼"],["缶詰","罐诘"],["間欠","间歇"],["関数","函数"],["関連","关联"],["強弁","强辩"],["金欠","金缺"],["空缶","空罐"],["薫製","熏制"],["欠員","缺员"],["欠陥","缺陷"],["欠勤","缺勤"],["欠航","缺航"],["欠場","缺场"],["欠食","缺食"],["欠席","缺席"],["欠測","缺测"],["欠損","缺损"],["欠点","缺点"],["欠如","缺如"],["欠配","缺配"],["欠番","缺番"],["欠品","缺品"],["欠乏","缺乏"],["欠落","缺落"],["欠礼","缺礼"],["雇用","雇佣"],["広範","广泛"],["抗弁","抗辩"],["合弁","合办"],["骨格","骨骼"],["酸欠","酸缺"],["車両","车辆"],["収集","搜集"],["出欠","出缺"],["障害","障碍"],["蒸留","蒸馏"],["浸食","浸蚀"],["浸透","渗透"],["世論","舆论"],["製缶","制罐"],["洗浄","洗涤"],["総合","综合"],["多弁","多辩"],["代弁","代辩"],["知恵","智慧"],["抽選","抽签"],["注釈","注释"],["鳥観","鸟瞰"],["沈殿","沉淀"],["転倒","颠倒"],["答弁","答辩"],["熱弁","热辩"],["能弁","能辩"],["廃虚","废墟"],["買弁","买办"],["発酵","发酵"],["抜粋","拔萃"],["病欠","病缺"],["編集","编辑"],["弁解","辩解"],["弁護","辩护"],["弁才","辩才"],["弁証","辩证"],["弁舌","辩舌"],["弁当","便当"],["弁駁","辩驳"],["弁髪","辫发"],["弁別","辨别"],["弁膜","瓣膜"],["弁明","辩明"],["弁論","辩论"],["補欠","补缺"],["放棄","抛弃"],["膨張","膨胀"],["脈拍","脉搏"],["無欠","无缺"],["猶予","犹豫"],["雄弁","雄辩"],["予科","预科"],["予感","预感"],["予期","预期"],["予見","预见"],["予言","预言"],["予後","预后"],["予稿","预稿"],["予行","预行"],["予告","预告"],["予算","预算"],["予習","预习"],["予審","预审"],["予選","预选"],["予想","预想"],["予測","预测"],["予断","预断"],["予知","预知"],["予兆","预兆"],["予定","预定"],["予熱","预热"],["予納","预纳"],["予備","预备"],["予報","预报"],["予防","预防"],["予約","预约"],["予冷","预冷"],["予鈴","预铃"],["略奪","掠夺"],["輪郭","轮廓"],["連携","联携"],["連合","联合"],["連想","联想"],["連邦","联邦"],["連名","联名"],["連盟","联盟"],["連絡","联络"],["連立","联立"],["詭弁","诡辩"],["沪液","滤液"],["沪過","滤过"],["沪紙","滤纸"],["沪布","滤布"]];

  const CJK_RE = /[\u3400-\u9FFF\uF900-\uFAFF\uD840-\uD888]/;
  const CJK_OR_KANA_RE = /[\u3000-\u30FF\u3400-\u9FFF\uF900-\uFAFF\uD840-\uD888]/;

  const FONT_FAMILY_ID = 'SCKanji_Pro_SC';
  const FONT_STYLE_ID = 'sckanji-pro-font-style';

  const FONT_PRESETS = [
    {
      label: 'MO UDShinGo SC Gb4 (+ Noto Sans SC / Microsoft YaHei)',
      stack: 'MO UDShinGo SC Gb4, Noto Sans SC, Microsoft YaHei, PingFang SC',
    },
    {
      label: 'Noto Sans SC',
      stack: 'Noto Sans SC, Source Han Sans SC, Microsoft YaHei, PingFang SC',
    },
    {
      label: 'Source Han Sans SC',
      stack: 'Source Han Sans SC, Noto Sans SC, Microsoft YaHei, PingFang SC',
    },
    {
      label: 'Microsoft YaHei',
      stack: 'Microsoft YaHei, Noto Sans SC, PingFang SC',
    },
    {
      label: 'PingFang SC',
      stack: 'PingFang SC, Hiragino Sans GB, Noto Sans SC, Microsoft YaHei',
    },
  ];

  const FONT_MODES = ['kanji_only', 'cjk_all', 'lang_zh_cn', 'off'];
  const FONT_MODE_LABELS = {
    kanji_only: '漢字のみ',
    cjk_all: '日本語全体（漢字＋かな）',
    lang_zh_cn: 'lang="zh-CN" 優先',
    off: 'OFF',
  };

  const DEFAULT_CONFIG = {
    enabled: true,
    excludedHosts: [],
    conversionMode: 'full', // 'full' (3,991 chars) | 'shinjitai' (295 chars)
    phraseEnabled: true, // Context-aware Japanese phrases (予定→预定, 弁護士→辩护士, 欠席→缺席, etc.)
    fontMode: 'kanji_only', // 'kanji_only' | 'cjk_all' | 'lang_zh_cn' | 'off'
    fontStack: FONT_PRESETS[0].stack,
    excludedChars: '', // Characters to never convert (e.g. "浜芸")
    customRules: '', // Custom rules "src=dst" separated by comma or newline
  };

  const SKIP_TAGS = new Set([
    'SCRIPT',
    'STYLE',
    'NOSCRIPT',
    'TEMPLATE',
    'TEXTAREA',
    'INPUT',
    'SELECT',
    'OPTION',
    'OPTGROUP',
    'CODE',
    'PRE',
    'KBD',
    'SAMP',
    'VAR',
    'MATH',
    'SVG',
    'IFRAME',
    'OBJECT',
    'EMBED',
    'CANVAS',
    'AUDIO',
    'VIDEO',
    'HEAD',
    'TITLE',
  ]);

  const SKIP_SELECTOR = [
    '[contenteditable=""]',
    '[contenteditable="true"]',
    '[contenteditable="plaintext-only"]',
    '[role="textbox"]',
    '[translate="no"]',
    '.notranslate',
    '[data-sckanji-ignore]',
    '.monaco-editor',
    '.CodeMirror',
    '.cm-editor',
    '.ace_editor',
    '.ProseMirror',
    '.tiptap',
    '.ql-editor',
    '[data-lexical-editor="true"]',
    '[data-slate-editor="true"]',
  ].join(',');

  // Extra protection when prepending local SC fonts: never touch icon/code/math elements
  const ICON_CLASS_RE =
    /\b(fa|fas|far|fab|fal|fad|fa-[\w-]+|bi|bi-[\w-]+|ri-[\w-]+|ti-[\w-]+|mdi|mdi-[\w-]+|codicon|octicon|glyphicon|material-icons[\w-]*|material-symbols[\w-]*|iconfont|icon|katex[\w-]*|mjx[\w-]*)\b/i;
  const PROTECTED_FONT_RE =
    /icon|symbol|awesome|codicon|octicon|glyph|icomoon|mono|code|courier|consolas|menlo|fira|jetbrains|katex|math|emoji/i;

  const STORAGE_KEY = 'sckanji_pro_config';
  const FRAME_BUDGET_MS = 12;

  // ==========================================================================
  // Build Character Maps
  // ==========================================================================
  function parsePairs(pairStr) {
    const map = new Map();
    const chars = Array.from(pairStr);
    for (let i = 0; i < chars.length; i += 2) {
      map.set(chars[i], chars[i + 1]);
    }
    return map;
  }

  const fullMap = parsePairs(FULL_MAP_PAIRS);
  const shinjitaiMap = parsePairs(SHINJITAI_MAP_PAIRS);

  // ==========================================================================
  // Config Storage Helpers
  // ==========================================================================
  function getStoredValue(key, defaultValue) {
    try {
      if (typeof GM_getValue === 'function') {
        return GM_getValue(key, defaultValue);
      }
    } catch {
      // Fallback below
    }
    return defaultValue;
  }

  function setStoredValue(key, value) {
    try {
      if (typeof GM_setValue === 'function') {
        GM_setValue(key, value);
      }
    } catch {
      // Ignore storage failures in restricted contexts
    }
  }

  function loadConfig() {
    const saved = getStoredValue(STORAGE_KEY, null);
    if (!saved || typeof saved !== 'object') {
      return { ...DEFAULT_CONFIG, excludedHosts: [] };
    }
    return {
      enabled: typeof saved.enabled === 'boolean' ? saved.enabled : DEFAULT_CONFIG.enabled,
      excludedHosts: Array.isArray(saved.excludedHosts) ? [...saved.excludedHosts] : [],
      conversionMode: saved.conversionMode === 'shinjitai' ? 'shinjitai' : 'full',
      phraseEnabled:
        typeof saved.phraseEnabled === 'boolean' ? saved.phraseEnabled : DEFAULT_CONFIG.phraseEnabled,
      fontMode: FONT_MODES.includes(saved.fontMode) ? saved.fontMode : DEFAULT_CONFIG.fontMode,
      fontStack:
        typeof saved.fontStack === 'string' && saved.fontStack.trim()
          ? saved.fontStack.trim()
          : DEFAULT_CONFIG.fontStack,
      excludedChars: typeof saved.excludedChars === 'string' ? saved.excludedChars : '',
      customRules: typeof saved.customRules === 'string' ? saved.customRules : '',
    };
  }

  let config = loadConfig();

  function saveConfig() {
    setStoredValue(STORAGE_KEY, config);
  }

  const currentHost = (typeof location !== 'undefined' && location.hostname) || '';

  function isHostExcluded(host) {
    return Boolean(host) && config.excludedHosts.includes(host);
  }

  function isActiveOnCurrentPage() {
    return config.enabled && !isHostExcluded(currentHost);
  }

  // ==========================================================================
  // Compiled Conversion Engine (Char Map + Phrases + Custom Rules + Exclusions)
  // ==========================================================================
  let activeBaseMap = fullMap;
  let excludedCharSet = new Set();
  let customSingleMap = new Map();
  let phraseLookup = new Map();
  let phraseRegex = null;
  let hasNonCjkCustomRule = false;

  function escapeRegex(s) {
    return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function parseCustomRules(raw) {
    const entries = [];
    if (!raw || !raw.trim()) return entries;
    const tokens = raw.split(/[\r\n,、;；]+/);
    for (const token of tokens) {
      const trimmed = token.trim();
      if (!trimmed) continue;
      // Support "A=B", "A->B", "A→B"
      const m = trimmed.match(/^(.+?)\s*(?:=|->|→)\s*(.*)$/);
      if (!m) continue;
      const src = m[1].trim();
      const dst = m[2].trim();
      if (src && src !== dst) {
        entries.push([src, dst]);
      }
    }
    return entries;
  }

  function compileConversionEngine() {
    activeBaseMap = config.conversionMode === 'shinjitai' ? shinjitaiMap : fullMap;

    excludedCharSet = new Set();
    for (const ch of config.excludedChars) {
      if (!/\s/.test(ch)) excludedCharSet.add(ch);
    }

    customSingleMap = new Map();
    phraseLookup = new Map();
    hasNonCjkCustomRule = false;

    const multiEntries = [];
    const customEntries = parseCustomRules(config.customRules);
    for (const [src, dst] of customEntries) {
      if (!CJK_RE.test(src)) hasNonCjkCustomRule = true;
      if (Array.from(src).length === 1 && Array.from(dst).length <= 1) {
        customSingleMap.set(src, dst);
      } else {
        multiEntries.push([src, dst]);
      }
    }

    // Add built-in Japanese phrase rules (lower precedence than user custom rules)
    if (config.phraseEnabled) {
      const customSrcSet = new Set(multiEntries.map(([s]) => s));
      for (const [src, dst] of PHRASE_ENTRIES) {
        if (customSrcSet.has(src)) continue;
        // Honor user-excluded characters: skip built-in phrases containing an excluded character
        let blocked = false;
        if (excludedCharSet.size > 0) {
          for (const ch of src) {
            if (excludedCharSet.has(ch)) {
              blocked = true;
              break;
            }
          }
        }
        if (!blocked) {
          multiEntries.push([src, dst]);
        }
      }
    }

    if (multiEntries.length > 0) {
      // Sort longest-first by code-point length for greedy matching
      multiEntries.sort((a, b) => Array.from(b[0]).length - Array.from(a[0]).length);
      for (const [src, dst] of multiEntries) {
        if (!phraseLookup.has(src)) phraseLookup.set(src, dst);
      }
      phraseRegex = new RegExp([...phraseLookup.keys()].map(escapeRegex).join('|'), 'g');
    } else {
      phraseRegex = null;
    }
  }

  compileConversionEngine();

  function convertSingleSegment(segment) {
    if (!segment) return { text: '', changed: false };
    if (!hasNonCjkCustomRule && !CJK_RE.test(segment)) {
      return { text: segment, changed: false };
    }
    let changed = false;
    let out = '';
    for (const ch of segment) {
      if (excludedCharSet.has(ch)) {
        out += ch;
        continue;
      }
      const custom = customSingleMap.get(ch);
      if (custom !== undefined) {
        out += custom;
        if (custom !== ch) changed = true;
        continue;
      }
      const mapped = activeBaseMap.get(ch);
      if (mapped !== undefined && mapped !== ch) {
        out += mapped;
        changed = true;
      } else {
        out += ch;
      }
    }
    return { text: out, changed };
  }

  function convertText(text) {
    if (!text) return null;
    if (!hasNonCjkCustomRule && !CJK_RE.test(text)) return null;

    if (!phraseRegex) {
      const res = convertSingleSegment(text);
      return res.changed ? res.text : null;
    }

    phraseRegex.lastIndex = 0;
    let lastIndex = 0;
    let changed = false;
    let out = '';
    let match;

    while ((match = phraseRegex.exec(text)) !== null) {
      if (match.index > lastIndex) {
        const seg = convertSingleSegment(text.slice(lastIndex, match.index));
        out += seg.text;
        if (seg.changed) changed = true;
      }
      const matched = match[0];
      const replacement = phraseLookup.get(matched);
      if (replacement !== undefined) {
        out += replacement;
        if (replacement !== matched) changed = true;
      } else {
        out += matched;
      }
      lastIndex = match.index + matched.length;
    }

    if (lastIndex === 0) {
      const res = convertSingleSegment(text);
      return res.changed ? res.text : null;
    }

    if (lastIndex < text.length) {
      const seg = convertSingleSegment(text.slice(lastIndex));
      out += seg.text;
      if (seg.changed) changed = true;
    }

    return changed && out !== text ? out : null;
  }

  // ==========================================================================
  // UI-Safe Local Font Engine (Zero Icon/Code Breakage)
  // ==========================================================================
  const originalInlineFontMap = new WeakMap();
  let originalHtmlLang = undefined; // undefined = not touched, null = had no lang attr

  function parseFontNames(stackStr) {
    return stackStr
      .split(',')
      .map((s) => s.trim().replace(/^["']|["']$/g, '').replace(/["'\\\r\n;{}]/g, '').trim())
      .filter(Boolean);
  }

  function buildFontFaceCss(fontNames, mode) {
    if (fontNames.length === 0) return '';
    const unicodeRange =
      mode === 'cjk_all'
        ? 'U+3000-30FF, U+3400-4DBF, U+4E00-9FFF, U+F900-FAFF, U+FF00-FFEF, U+20000-2FA1F'
        : 'U+3400-4DBF, U+4E00-9FFF, U+F900-FAFF, U+20000-2FA1F';

    const regularSrc = fontNames.map((n) => `local("${n}")`).join(', ');
    const boldSrc = fontNames
      .flatMap((n) => [
        `local("${n} Bold")`,
        `local("${n}-Bold")`,
        `local("${n} Medium")`,
        `local("${n}")`,
      ])
      .join(', ');

    return [
      `@font-face {`,
      `  font-family: "${FONT_FAMILY_ID}";`,
      `  src: ${regularSrc};`,
      `  unicode-range: ${unicodeRange};`,
      `  font-weight: 100 599;`,
      `  font-style: normal;`,
      `}`,
      `@font-face {`,
      `  font-family: "${FONT_FAMILY_ID}";`,
      `  src: ${boldSrc};`,
      `  unicode-range: ${unicodeRange};`,
      `  font-weight: 600 900;`,
      `  font-style: normal;`,
      `}`,
    ].join('\n');
  }

  function installFontEnvironment() {
    if (typeof document === 'undefined') return;
    uninstallFontEnvironment();

    if (config.fontMode === 'off') return;

    if (config.fontMode === 'lang_zh_cn') {
      const html = document.documentElement;
      if (html) {
        originalHtmlLang = html.getAttribute('lang');
        html.setAttribute('lang', 'zh-CN');
      }
      return;
    }

    const fontNames = parseFontNames(config.fontStack);
    const css = buildFontFaceCss(fontNames, config.fontMode);
    if (!css) return;

    const style = document.createElement('style');
    style.id = FONT_STYLE_ID;
    style.textContent = css;
    (document.head || document.documentElement).appendChild(style);
  }

  function uninstallFontEnvironment() {
    if (typeof document === 'undefined') return;

    const existingStyle = document.getElementById(FONT_STYLE_ID);
    if (existingStyle && existingStyle.parentNode) {
      existingStyle.parentNode.removeChild(existingStyle);
    }

    if (originalHtmlLang !== undefined && document.documentElement) {
      if (originalHtmlLang === null) {
        document.documentElement.removeAttribute('lang');
      } else {
        document.documentElement.setAttribute('lang', originalHtmlLang);
      }
      originalHtmlLang = undefined;
    }

    if (document.body) {
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_ELEMENT);
      let el = document.body;
      while (el) {
        const saved = originalInlineFontMap.get(el);
        if (saved !== undefined) {
          if (saved.value) {
            el.style.setProperty('font-family', saved.value, saved.priority);
          } else {
            el.style.removeProperty('font-family');
          }
          originalInlineFontMap.delete(el);
        }
        el = walker.nextNode();
      }
    }
  }

  function isProtectedFontElement(el) {
    if (!el || el.nodeType !== Node.ELEMENT_NODE) return true;
    const tag = el.tagName ? el.tagName.toUpperCase() : '';
    if (SKIP_TAGS.has(tag)) return true;
    const cls = typeof el.className === 'string' ? el.className : '';
    if (cls && ICON_CLASS_RE.test(cls)) return true;
    return false;
  }

  function applySafeElementFont(el, textSample) {
    if (config.fontMode !== 'kanji_only' && config.fontMode !== 'cjk_all') return;
    if (!el || originalInlineFontMap.has(el)) return;
    if (isProtectedFontElement(el)) return;

    // Only touch elements that actually contain Hanzi (or CJK/Kana in cjk_all mode)
    const triggerRe = config.fontMode === 'cjk_all' ? CJK_OR_KANA_RE : CJK_RE;
    if (!triggerRe.test(textSample)) return;

    if (typeof getComputedStyle !== 'function' || !el.style) return;

    let computedFont = '';
    try {
      computedFont = getComputedStyle(el).fontFamily || '';
    } catch {
      return;
    }

    if (!computedFont || computedFont.includes(FONT_FAMILY_ID)) return;
    // Double protection: check the PRIMARY font family (not trailing emoji/symbol fallbacks used by GitHub/Tailwind!)
    const primaryFont = computedFont.split(',')[0] || '';
    if (PROTECTED_FONT_RE.test(primaryFont)) return;

    originalInlineFontMap.set(el, {
      value: el.style.getPropertyValue('font-family'),
      priority: el.style.getPropertyPriority('font-family'),
    });

    // Prepend SCKanji_Pro_SC while strictly preserving the element's exact original font stack!
    el.style.setProperty('font-family', `"${FONT_FAMILY_ID}", ${computedFont}`, 'important');
  }

  // ==========================================================================
  // Element & Node Skip Checks (Shared by TreeWalker and MutationObserver)
  // ==========================================================================
  function shouldSkipElement(el) {
    if (!el || el.nodeType !== Node.ELEMENT_NODE) return true;
    const tag = el.tagName ? el.tagName.toUpperCase() : '';
    if (SKIP_TAGS.has(tag)) return true;
    if (el.isContentEditable) return true;
    if (typeof el.closest === 'function' && el.closest(SKIP_SELECTOR)) return true;
    return false;
  }

  function shouldSkipTextNode(textNode) {
    if (!textNode || textNode.nodeType !== Node.TEXT_NODE) return true;
    let el = textNode.parentElement;
    if (!el) return true;
    if (shouldSkipElement(el)) return true;
    while (el) {
      const tag = el.tagName ? el.tagName.toUpperCase() : '';
      if (SKIP_TAGS.has(tag) || el.isContentEditable) return true;
      el = el.parentElement;
    }
    return false;
  }

  // ==========================================================================
  // DOM Processing & Restoration
  // ==========================================================================
  const originalTextMap = new WeakMap();
  const convertedTextMap = new WeakMap();

  let originalTitle = null;
  let convertedTitle = null;
  let observer = null;
  let titleObserver = null;
  let isActive = false;

  const pendingRoots = new Set();
  const pendingWalkers = [];
  const pendingTextNodes = new Set();
  let flushScheduled = false;

  function processTextNode(node) {
    if (!isActive || !node || !node.isConnected) return;
    if (shouldSkipTextNode(node)) return;

    const current = node.nodeValue;
    if (!current) return;

    // Apply UI-safe local SC font to parent element if it contains CJK text (even for identical Kanji like 学・国)
    applySafeElementFont(node.parentElement, current);

    // Ignore our own text write
    if (convertedTextMap.get(node) === current) return;

    const converted = convertText(current);
    if (converted === null || converted === current) {
      originalTextMap.delete(node);
      convertedTextMap.delete(node);
      return;
    }

    originalTextMap.set(node, current);
    convertedTextMap.set(node, converted);
    node.nodeValue = converted;
  }

  function convertTitle() {
    if (!isActive || typeof document === 'undefined') return;
    const current = document.title;
    if (!current || current === convertedTitle) return;
    const converted = convertText(current);
    if (converted !== null && converted !== current) {
      originalTitle = current;
      convertedTitle = converted;
      document.title = converted;
    } else {
      originalTitle = null;
      convertedTitle = null;
    }
  }

  function restoreTitle() {
    if (typeof document === 'undefined') return;
    if (originalTitle !== null && document.title === convertedTitle) {
      document.title = originalTitle;
    }
    originalTitle = null;
    convertedTitle = null;
  }

  function createSafeTextWalker(root) {
    return document.createTreeWalker(
      root,
      NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT,
      {
        acceptNode(node) {
          if (node.nodeType === Node.ELEMENT_NODE) {
            return shouldSkipElement(node)
              ? NodeFilter.FILTER_REJECT
              : NodeFilter.FILTER_SKIP;
          }
          return NodeFilter.FILTER_ACCEPT;
        },
      }
    );
  }

  function processWalkerChunk(walker, budgetStart) {
    let node;
    let count = 0;
    while ((node = walker.nextNode())) {
      processTextNode(node);
      count++;
      if (budgetStart && count % 64 === 0 && performance.now() - budgetStart > FRAME_BUDGET_MS) {
        return false;
      }
    }
    return true;
  }

  function restoreSubtree(root) {
    if (!root) return;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      const orig = originalTextMap.get(node);
      if (orig !== undefined && node.nodeValue === convertedTextMap.get(node)) {
        node.nodeValue = orig;
      }
      originalTextMap.delete(node);
      convertedTextMap.delete(node);
    }
  }

  function scheduleFlush() {
    if (flushScheduled || !isActive) return;
    flushScheduled = true;
    const raf =
      typeof requestAnimationFrame === 'function'
        ? requestAnimationFrame
        : (fn) => setTimeout(fn, 16);
    raf(flushQueue);
  }

  function flushQueue() {
    flushScheduled = false;
    if (!isActive) {
      pendingRoots.clear();
      pendingWalkers.length = 0;
      pendingTextNodes.clear();
      return;
    }

    const start = typeof performance !== 'undefined' ? performance.now() : 0;

    for (const textNode of pendingTextNodes) {
      pendingTextNodes.delete(textNode);
      processTextNode(textNode);
      if (start && performance.now() - start > FRAME_BUDGET_MS) {
        scheduleFlush();
        return;
      }
    }

    for (const root of pendingRoots) {
      pendingRoots.delete(root);
      if (!root.isConnected || shouldSkipElement(root)) continue;
      pendingWalkers.push(createSafeTextWalker(root));
    }

    while (pendingWalkers.length > 0) {
      const walker = pendingWalkers[0];
      const completed = processWalkerChunk(walker, start);
      if (!completed) {
        scheduleFlush();
        return;
      }
      pendingWalkers.shift();
      if (start && performance.now() - start > FRAME_BUDGET_MS && pendingWalkers.length > 0) {
        scheduleFlush();
        return;
      }
    }
  }

  function startObserving() {
    if (!document.body) return;
    if (!observer) {
      observer = new MutationObserver((mutations) => {
        if (!isActive) return;
        for (const m of mutations) {
          if (m.type === 'characterData') {
            if (m.target.nodeType === Node.TEXT_NODE) {
              if (convertedTextMap.get(m.target) !== m.target.nodeValue) {
                pendingTextNodes.add(m.target);
              }
            }
          } else if (m.type === 'childList') {
            for (const added of m.addedNodes) {
              if (added.nodeType === Node.ELEMENT_NODE) {
                if (!shouldSkipElement(added)) {
                  pendingRoots.add(added);
                }
              } else if (added.nodeType === Node.TEXT_NODE) {
                pendingTextNodes.add(added);
              }
            }
          }
        }
        if (pendingRoots.size > 0 || pendingTextNodes.size > 0) {
          scheduleFlush();
        }
      });
    }
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
    });

    const titleEl = document.querySelector('title');
    if (titleEl) {
      if (!titleObserver) {
        titleObserver = new MutationObserver(() => {
          if (isActive) convertTitle();
        });
      }
      titleObserver.observe(titleEl, { childList: true, characterData: true, subtree: true });
    }
  }

  function stopObserving() {
    if (observer) observer.disconnect();
    if (titleObserver) titleObserver.disconnect();
    pendingRoots.clear();
    pendingWalkers.length = 0;
    pendingTextNodes.clear();
  }

  function activate() {
    if (isActive) return;
    isActive = true;
    installFontEnvironment();
    convertTitle();
    if (document.body) {
      pendingRoots.add(document.body);
      scheduleFlush();
      startObserving();
    }
  }

  function deactivate() {
    if (!isActive) return;
    isActive = false;
    stopObserving();
    restoreTitle();
    if (document.body) {
      restoreSubtree(document.body);
    }
    uninstallFontEnvironment();
  }

  function reapply() {
    const wasActive = isActive;
    if (wasActive) deactivate();
    compileConversionEngine();
    if (isActiveOnCurrentPage()) activate();
    refreshMenu();
  }

  // ==========================================================================
  // Tampermonkey / Violentmonkey Pro Menu Commands
  // ==========================================================================
  const registeredMenuIds = [];

  function registerMenu(label, handler) {
    const id = GM_registerMenuCommand(label, handler);
    if (id !== undefined) registeredMenuIds.push(id);
  }

  function refreshMenu() {
    if (typeof GM_registerMenuCommand !== 'function') return;

    if (typeof GM_unregisterMenuCommand === 'function') {
      while (registeredMenuIds.length > 0) {
        try {
          GM_unregisterMenuCommand(registeredMenuIds.pop());
        } catch {
          // Ignore managers that do not support unregister
        }
      }
    }

    registerMenu(
      config.enabled ? 'SCKanji Pro: ON（クリックでOFF）' : 'SCKanji Pro: OFF（クリックでON）',
      () => {
        config.enabled = !config.enabled;
        saveConfig();
        reapply();
      }
    );

    if (currentHost) {
      const excluded = isHostExcluded(currentHost);
      registerMenu(
        excluded
          ? `このサイトの除外を解除 (${currentHost})`
          : `このサイトを除外する (${currentHost})`,
        () => {
          const idx = config.excludedHosts.indexOf(currentHost);
          if (idx === -1) config.excludedHosts.push(currentHost);
          else config.excludedHosts.splice(idx, 1);
          saveConfig();
          reapply();
        }
      );
    }

    const modeLabel = config.conversionMode === 'full' ? '完全版 (3,991字)' : '新字体のみ (295字)';
    registerMenu(`変換モード: ${modeLabel}`, () => {
      config.conversionMode = config.conversionMode === 'full' ? 'shinjitai' : 'full';
      saveConfig();
      reapply();
    });

    registerMenu(
      `熟語・文脈変換: ${config.phraseEnabled ? 'ON' : 'OFF'}`,
      () => {
        config.phraseEnabled = !config.phraseEnabled;
        saveConfig();
        reapply();
      }
    );

    registerMenu(`フォント適用: ${FONT_MODE_LABELS[config.fontMode]}`, () => {
      const idx = FONT_MODES.indexOf(config.fontMode);
      config.fontMode = FONT_MODES[(idx + 1) % FONT_MODES.length];
      saveConfig();
      reapply();
    });

    const primaryFont = parseFontNames(config.fontStack)[0] || '未設定';
    registerMenu(`フォント指定 (現在: ${primaryFont})`, () => {
      if (typeof prompt !== 'function') return;
      const presetHelp = FONT_PRESETS.map((p, i) => `${i + 1}: ${p.label}`).join('\n');
      const input = prompt(
        `使用するローカル簡体字フォント名（カンマ区切りで優先順指定可）またはプリセット番号を入力してください：\n\n${presetHelp}`,
        config.fontStack
      );
      if (input === null) return;
      const trimmed = input.trim();
      if (!trimmed) return;
      const num = Number(trimmed);
      if (Number.isInteger(num) && num >= 1 && num <= FONT_PRESETS.length) {
        config.fontStack = FONT_PRESETS[num - 1].stack;
      } else {
        config.fontStack = trimmed;
      }
      saveConfig();
      reapply();
    });

    const exclCount = excludedCharSet.size;
    registerMenu(`除外文字を設定 (現在: ${exclCount}文字)`, () => {
      if (typeof prompt !== 'function') return;
      const input = prompt(
        '変換しない漢字をそのまま並べて入力してください（例: 浜芸 / 空欄で解除）：',
        config.excludedChars
      );
      if (input === null) return;
      config.excludedChars = input.replace(/\s+/g, '');
      saveConfig();
      reapply();
    });

    const customCount = parseCustomRules(config.customRules).length;
    registerMenu(`カスタム変換ルール (現在: ${customCount}件)`, () => {
      if (typeof prompt !== 'function') return;
      const input = prompt(
        'カスタム変換ルールを「原=変換後」の形式でカンマ区切り入力してください（例: 予定=预定, 桜=樱 / 空欄で解除）：',
        config.customRules
      );
      if (input === null) return;
      config.customRules = input.trim();
      saveConfig();
      reapply();
    });

    registerMenu('設定を初期値にリセット', () => {
      config = { ...DEFAULT_CONFIG, excludedHosts: [] };
      saveConfig();
      reapply();
    });
  }

  // ==========================================================================
  // Hydration-Safe Initialization
  // ==========================================================================
  function init() {
    refreshMenu();
    if (!isActiveOnCurrentPage()) return;

    const start = () => {
      if (isActiveOnCurrentPage()) activate();
    };
    if (typeof requestIdleCallback === 'function') {
      requestIdleCallback(start, { timeout: 300 });
    } else {
      setTimeout(start, 150);
    }
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', init, { once: true });
    } else {
      init();
    }
  }
})();
