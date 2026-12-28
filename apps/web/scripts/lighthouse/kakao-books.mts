/** Kakao 책 검색의 응답을 흉내 낸다. 글의 길이와 응답의 크기는 실제 응답의 가운데 값에 맞췄다. (#109) */
const TOTAL_COUNT = 20_000
const CONTENTS_LENGTH = 253

export const PAGE_SIZE = 10
/** 재는 동안 여는 페이지는 2페이지까지다. */
export const BOOK_COUNT = PAGE_SIZE * 2

// 글꼴은 글자 묶음마다 파일이 나뉘어 있다. 글자가 다양해야 실제처럼 여러 파일을 받는다.
const TITLES = [
  '새벽 창가에 머문 편지',
  '골목 끝 작은 빵집의 하루',
  '느리게 걷는 숲 산책',
  '푸른 밤을 건너는 법',
  '처음 만나는 별자리 여행',
  '오래된 서점의 겨울',
  '바닷가 우체국 이야기',
  '흔들리는 마음 붙잡기',
  '할머니의 텃밭과 부엌',
  '구름 위에서 쓴 일기',
  '도시를 떠난 고양이 (양장본)',
  '커피 볶는 시간 2',
  '잃어버린 지도를 찾아서',
  '여름 끝자락, 우리 둘',
  '빛나는 순간을 엮다',
  '햇살 좋은 날의 뜨개질',
  '낯선 역에서 내리다',
  '천천히 읽는 동네 역사',
  '꿈꾸는 목수의 책상',
  '달빛 아래 춤추는 섬',
]
const AUTHORS = ['윤해솔', '차민준', '백서윤', '류태겸', '문가온']
const PUBLISHERS = ['늘봄출판', '책과나무숲', '물결', '한빛뜰', '여백의숲']
const SENTENCES = [
  '바쁜 하루를 보내고 돌아온 저녁, 주인공은 낡은 서랍 속에서 이름 없는 편지 한 통을 발견한다.',
  '계절이 바뀔 때마다 조금씩 달라지는 골목의 풍경과 그곳을 지키는 사람들의 이야기를 담았다.',
  '저자는 십여 년 동안 모은 기록을 바탕으로 평범한 일상이 품은 뜻밖의 즐거움을 들려준다.',
  '서로 다른 길을 걷던 두 사람은 폭설로 멈춘 기차에서 만나 잊고 지낸 꿈을 떠올린다.',
  '짧은 글과 그림을 함께 엮어 어느 쪽을 펼쳐도 편안하게 읽을 수 있다.',
  '책장을 덮고 나면 곁에 있는 이웃의 안부를 묻고 싶어진다.',
]

const pick = (values: string[], index: number) => values[index % values.length] ?? ''

const createContents = (index: number) =>
  SENTENCES.map((_, order) => pick(SENTENCES, index + order))
    .join(' ')
    .slice(0, CONTENTS_LENGTH)

const createBook = (index: number) => {
  const title = pick(TITLES, index)
  const bookId = 1_000_000 + index
  const cover = `http://t1.daumcdn.net/lbook/image/${index}?timestamp=20260101000000`

  return {
    authors: [pick(AUTHORS, index)],
    contents: createContents(index),
    datetime: '2026-01-01T00:00:00.000+09:00',
    isbn: `${1_100_000_000 + index} ${9_791_100_000_000 + index}`,
    price: 16_000 + (index % 5) * 1000,
    publisher: pick(PUBLISHERS, index),
    sale_price: 14_400 + (index % 5) * 900,
    status: '정상판매',
    thumbnail: `https://search1.kakaocdn.net/thumb/R120x174.q85/?fname=${encodeURIComponent(cover)}`,
    title,
    translators: [],
    url: `https://search.daum.net/search?w=bookpage&bookId=${bookId}&q=${encodeURIComponent(title)}`,
  }
}

export const createKakaoResponse = (page: number) => ({
  meta: { is_end: false, pageable_count: 1000, total_count: TOTAL_COUNT },
  documents: Array.from({ length: PAGE_SIZE }, (_, order) =>
    createBook((page - 1) * PAGE_SIZE + order),
  ),
})

/** 그 페이지의 책이 보이는지 확인할 때 쓴다. */
export const getFirstTitle = (page: number) => pick(TITLES, (page - 1) * PAGE_SIZE)
