// Discogs credits and iTunes storefront labels. The first name is the local search term.
export const artistNames = [
  ["검정치마", "The Black Skirts"],
  ["조덕배", "Jo Duck Bai"],
  ["김완선", "Kim Wan Sun"],
  ["임현정", "Lim Hyunjung", "Lim Hyun Jung"],
  ["백현진", "Hyunjhin Baik", "Bek Hyunjin"],
  ["조용필", "Cho Yong-pil", "Jo Yong Pil"],
  ["정태춘", "Cheong Tae Choon", "Chung Tae Chun", "Jung Tae Choon", "Joung Tae Choon"],
  ["김광석", "Kim Kwang Seok", "Kim Kwang Suk", "Kim Gwang Seok"],
  ["시인과 촌장", "Siinkwa Chonjang", "Towner & Town Chief"],
  ["신승훈", "Shin Seung Hun"],
  ["이문세", "Lee Moon Sae", "Lee Moon Se"],
  ["유재하", "Yoo Jae Ha", "Yu Jae Ha"],
  ["김현식", "Kim Hyun Sik", "Kim Hyun Shik"],
  ["들국화", "Deulgukhwa"],
  ["산울림", "Sanullim", "San Ul Lim"],
  ["송창식", "Song Chang Sik", "Song Chang Shik"],
  ["양희은", "Yang Hee Eun"],
  ["한대수", "Han Dae Soo"],
  ["김민기", "Kim Min Ki"],
  ["전인권", "Jeon In Kwon"],
  ["봄여름가을겨울", "SSaW", "Spring Summer Fall Winter", "Spring Summer Autumn Winter", "Bom Yeoreum Gaeul Gyeoul"],
  ["빛과소금", "Light and Salt", "Light & Salt", "The Light and The Salt", "Bitgwa Sogeum"],
  ["윤상", "Yoon Sang", "YoonSang"],
  ["신촌블루스", "Shinchon Blues", "Sinchon Blues"],
  ["이치현과 벗님들", "이치현", "벗님들", "Lee Chi Hyun & His Friends", "Lee Chihyun"],
  ["이장희", "Jang-Hee Lee", "Lee Jang Hee"],
  ["이날치", "LEENALCHI"],
  ["혁오", "Hyukoh"],
  ["동물원", "Zoo", "Dongmulwon"],
  ["이선희", "Lee Sun Hee", "Lee Seon Hee"],
  ["해바라기", "Sunflower", "Haebaragi"],
  ["조하문", "Cho Ha Moon", "Jo Ha Moon"],
  ["임지훈", "Lim Ji Hoon", "Im Ji Hoon", "Im Ji Hun"],
  ["최성원", "Choi Sung Won"],
  ["박학기", "Park Hak Ki", "Park Haki"],
  ["신해철", "Shin Hae Chul", "Shin Hae Cheol"],
  ["이상은", "Lee Sang Eun", "Lee Tzsche"],
  ["양병집", "Yang Byeong Jib"],
  ["트윈 폴리오", "Twin Folio"],
  ["어니언스", "Onions"],
  ["조영욱", "Jo Yeong-Wook", "Cho Young Wuk"],
  ["오석준", "Oh Seok Jun"],
  ["양수경", "Yang Soo Kyung"],
  ["강인원", "Kang In Won"],
  ["배따라기", "Baettaragi"],
  ["김종찬", "Kim Jong Chan"],
  ["김도향", "Kim Do Hyang"],
  ["이광조", "Lee Kwang Cho"],
  ["버스커 버스커", "Busker Busker"],
  ["넥스트", "N.EX.T"],
  ["尾崎亜美", "Amii Ozaki", "Ami Ozaki"],
  ["松任谷由実", "Yumi Matsutoya"],
]

// Some stores return only a translated title even for a Korean search.
// Keep translations scoped to the artist, especially short titles such as 꿈.
export const trackNames: Record<string, string[][]> = {
  검정치마: [["좋아해줘", "Want Your Love"], ["난 아니에요", "That's Not Me"], ["이별노래", "Goodbye"]],
  김완선: [["가장무도회", "Masquerade"]],
  백현진: [["빛23", "Light23"], ["모과", "Mogwa"]],
  Ex: [["봉쥬르 쥬템므", "Bonjour Je t'aime"]],
  조용필: [
    ["미워 미워 미워", "Hateful"],
    ["킬리만자로의 표범", "Leopard of Mt.Kilimanjaro", "Leopard of Killimandjaro"],
    ["꿈", "The Dreams", "Dream"],
    ["이젠 그랬으면 좋겠네", "Let It Be"],
  ],
  오석준: [["우리들이 함께 있는 밤", "The night we're together", "The Night We Are Together"]],
  양수경: [["인연", "Relationship"]],
  조하문: [["내 아픔 아는 당신께", "To You Who Knows My Sorrow"]],
  "버스커 버스커": [["봄바람", "Spring Wind"]],
  "트윈 폴리오": [["하얀 손수건", "White Handkerchief", "A White Handkerchief"]],
  솔개트리오: [["떠난 사람", "The One Who Left"]],
  혁오: [["가죽자켓", "Leather Jacket"]],
  신해철: [["연극속에서", "In a Play"]],
  동물원: [
    ["말하지 못한 내 사랑", "My Love that I Could Not Say", "I Couldn't Tell You My Love"],
    ["흐린 가을 하늘에 편지를 써", "Writing a Letter on a Cloudy Day in Autumn", "Write a Letter To the Cloudy Autumn Sky"],
  ],
  김도향: [["밤의 찬가", "The Hymn of Night", "Hyum for Night"]],
  신촌블루스: [["그대없는 거리", "The Street Without You"]],
  봄여름가을겨울: [["거리의 악사", "Street Player"]],
  산울림: [["아니 벌써", "Already Now"], ["개구장이", "A Naughty Boy"], ["내 마음에 주단을 깔고", "Spread Silk On My Heart"]],
  김광석: [["너무 아픈 사랑은 사랑이 아니었음을", "너무 아픈 사랑은 사랑이 아니였음을"]],
  "이치현과 벗님들": [["집시여인", "짚시여인", "Gypsy Woman"]],
  정태춘: [["시인의 마을", "詩人의 마을", "Poet's the Village"]],
}

// Discogs collection entries only include the compilation credit.
export const compilationArtists = new Map([
  ["25 Jaar Popmuziek - 1983", new Map([["Beat It", "Michael Jackson"]])],
])

// These saved searches target a different song from the selected LP track.
// Verify the recording even when the storefront returns a translation or an instrumental first.
export const customRecordings = new Map([
  ["Meisou 尾崎亜美 · Shady", { artist: "尾崎亜美", title: "冥想 = Meisou" }],
  ["그대 떠난후(디깅클럽서울 Ver.)", { artist: "1415", title: "그대 떠난후 = Don't Go Babe" }],
])

// A movement can be indexed under the conductor or soloist, without the composer.
// Require both the credited performer and the work in the store metadata.
export const classicalWorks = [
  {
    source: /Sibelius.*Symphonie Nr\. 7/i,
    query: "Karajan Sibelius Symphony 7",
    performer: /Karajan/i,
    work: /symphony (?:no\.? )?7\b.*op\.? 105\b/i,
  },
  {
    source: /Rachmaninoff.*Piano Concertos Nos\. 1 And 2/i,
    query: "Ashkenazy Previn Rachmaninoff Piano Concerto 2",
    performer: /Ashkenazy/i,
    work: /piano concerto (?:no\.? )?[12]\b/i,
    composer: /rachmaninov|rachmaninoff/i,
  },
  {
    source: /Vivaldi.*Le Quattro Stagioni/i,
    query: "Vivaldi I Musici Ayo Four Seasons",
    performer: /I Musici|F[eé]lix Ayo/i,
    work: /four seasons|quattro stagioni|RV\s*(?:269|315|293|297)\b/i,
  },
  {
    source: /Ansermet.*Pictures at an exhibition/i,
    query: "Ansermet Pictures at an Exhibition",
    performer: /Ansermet/i,
    work: /pictures at an exhibition|tableaux d['’]une exposition/i,
  },
]
