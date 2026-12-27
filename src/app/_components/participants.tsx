import Image from "next/image";
import { Plus } from "lucide-react";

const partners = [
  ["Vựa và hợp tác xã", "Báo ngày hái, địa chỉ lấy hàng và số ký xoài cần gửi. So sánh tiền xe với mức đang trả rồi quyết định có ghép chuyến hay không."],
  ["Nhà máy chế biến", "Cho biết cần mua giống xoài nào, số lượng bao nhiêu và giờ nào có thể nhận. Nhân viên kiểm tra chất lượng xem trước phiếu của từng lô."],
  ["Nhà xe", "Kiểm tra đường vào từng vựa, chọn xe vừa tải và thống nhất giờ lấy hàng. Nếu có phụ phí, nhà xe báo trước để các bên cùng chốt."],
];

export function Participants() {
  return (
    <section id="doi-tac" className="market-partners">
      <div className="freight-grid items-start">
        <div>
          <p className="eyebrow">Các bên tham gia</p>
          <h2><span className="type-mask"><span>Ai làm gì</span></span> <span className="type-mask"><span><em>trước giờ xe chạy?</em></span></span></h2>
          <figure className="cutout-art green-bunch">
            <Image
              src="/cutout-green.webp"
              alt="Cụm xoài keo xanh tươi kèm lá xanh"
              width={992}
              height={488}
              loading="eager"
              sizes="(max-width: 800px) 86vw, 390px"
            />
          </figure>
        </div>
        <div>
          {partners.map(([title, description]) => (
            <article key={title} className="partner-row">
              <h3>{title}</h3>
              <p>{description}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Traceability() {
  return (
    <section id="truy-xuat" className="freight-grid">
      <div>
        <p className="eyebrow">Truy xuất nguồn gốc</p>
        <h2><span className="type-mask"><span>Mỗi lô xoài</span></span> <span className="type-mask"><span><em>có mã riêng.</em></span></span></h2>
        <p className="lead">Chỉ cần quét mã QR của chuyến xe, xưởng có thể mở phiếu của từng lô và đối chiếu với tem trên sọt.</p>
      </div>
      <div className="trace-list">
        <div className="trace-records"><h3>Phiếu chuyến xe</h3>
        <p>Điểm đón, lịch trình và danh sách lô trên xe.</p>

          <h3>Phiếu từng lô</h3>
          <p>Giống xoài, điểm gom và kết quả kiểm tra.</p>
          <h3>Biên bản nhận hàng</h3>
          <p>Khối lượng thực nhận và lý do từ chối nếu có.</p>
        </div>
      </div>
    </section>
  );
}

const answers = [
  ["Vựa cần chuẩn bị gì trước khi ghép chuyến?", "Chuẩn bị giống xoài, khối lượng, độ chín, giờ cắt, điểm đón và ảnh kiểm tra. Hãy báo trước nếu đường vào vựa hẹp hoặc cần xe trung chuyển."],
  ["Một lô có thể chia cho hai xe không?", "Không. Mỗi lô đi trọn trên một xe. Nếu xe không đủ chỗ, đội điều phối cần đổi xe hoặc sắp xếp chuyến khác."],
  ["Nếu một vựa rút khỏi chuyến thì sao?", "Đội điều phối tính lại tải trọng, lịch đón và phần cước của các vựa còn lại để các bên xác nhận lại trước khi xe chạy."],
  ["Nếu xưởng trả lại một lô, các lô khác có bị trả theo không?", "Không. Xưởng kiểm tra và quyết định nhận từng lô riêng. Vựa có hàng bị trả chịu chi phí tách hàng và chở về theo thỏa thuận trước chuyến."],
  ["Quét mã QR có thấy giá mua bán không?", "Không. Giá mua bán, số điện thoại, tên cá nhân và ảnh gốc chỉ dành cho người có quyền xem hồ sơ nội bộ."],
];

export function Questions() {
  return (
    <section id="hoi-dap" className="border-t border-[#ced8ce]">
      <div className="freight-grid items-start">
        <div>
          <p className="eyebrow">Hỏi đáp</p>
          <h2><span className="type-mask"><span>Trước khi</span></span> <span className="type-mask"><span><em>chốt chuyến</em></span></span></h2>
          <figure className="cutout-art blush-bunch">
            <Image
              src="/cutout-blush.webp"
              alt="Cụm xoài ửng hồng chín tươi kèm lá xanh"
              width={771}
              height={636}
              loading="eager"
              sizes="(max-width: 800px) 84vw, 390px"
            />
          </figure>
        </div>
        <div>
          {answers.map(([question, answer]) => (
            <details key={question} className="group border-b border-[#ced8ce]">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-lg font-semibold">
                {question}
                <Plus size={20} className="shrink-0 transition-transform group-open:rotate-45" aria-hidden="true" />
              </summary>
              <p className="pb-6 text-base leading-relaxed text-[#47594f]">{answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
