// FEAT-018 AC-06. 공유 주소는 지금 열려 있는 사이트 주소에 붙인다(배포 환경마다 주소가 다르다)
export function pageAddress(slug: string): string {
  return `${window.location.origin}/p/${slug}`;
}

// 화면에 보일 때는 https://를 뺀다
export function displayAddress(address: string): string {
  return address.replace(/^https?:\/\//, "");
}
