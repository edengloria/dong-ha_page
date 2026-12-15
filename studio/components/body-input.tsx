import type { PortableTextInputProps } from 'sanity'
import './writing.css'

export function BodyInput(props: PortableTextInputProps) {
  return <div className="research-editor">
    <aside className="writing-help" aria-label="Writing and image help">
      <p><strong>이어 쓰기</strong> · Studio의 저장 상태가 완료된 뒤 탭을 닫으세요. 다른 기기에서 같은 계정으로 로그인하고 <strong>Drafts</strong>에서 다시 열 수 있어요.</p>
      <p><strong>본문에 사진 넣기</strong> · 원하는 문단에 커서를 두고 삽입 메뉴의 <strong>Figure / image</strong>를 눌러 파일을 선택하세요. 데스크톱에서는 이미지 붙여넣기도 됩니다.</p>
      <p><strong>업로드 전에 확인</strong> · 글 초안은 공개되지 않지만 업로드한 이미지의 주소는 공개로 접근할 수 있어요. 회사 내부 자료나 개인정보는 올리기 전에 가려주세요.</p>
    </aside>
    {props.renderDefault(props)}
  </div>
}
