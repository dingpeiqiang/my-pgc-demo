/** 四川省地市编码与名称（演示统一引用） */
export const SC_CITY_MAP: Record<string, string> = {
  '510100': '成都',
  '510700': '绵阳',
  '510600': '德阳',
  '511300': '南充',
  '511400': '宜宾',
  '510500': '泸州',
  '511100': '乐山',
  '511600': '达州',
  '512000': '眉山',
  '510300': '自贡',
}

export function cityName(code: string): string {
  return SC_CITY_MAP[code] ?? code
}