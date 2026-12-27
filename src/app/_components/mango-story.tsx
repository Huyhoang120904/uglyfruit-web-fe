import { RouteSection } from "./route-section";
import Image from "next/image";
import { RegistrationLinks } from "./registration-links";

export function MangoStory() {
  return (
    <>
      <RouteSection />
      <section id="chia-cuoc" className="cost-section">
        <div className="freight-grid">
          <figure className="cutout-art cost-photo">
            <Image
              src="/cutout-harvest.webp"
              alt="Bàn tay nhà vườn nâng hai quả xoài xanh vừa thu hoạch"
              width={573}
              height={974}
              loading="eager"
              sizes="(max-width: 800px) 82vw, 420px"
            />
          </figure>
          <div className="cost-content">
            <p className="eyebrow">Cách chia tiền xe</p>
            <h2><span className="type-mask"><span>Mỗi vựa trả</span></span> <span className="type-mask"><span><em>bao nhiêu?</em></span></span></h2>
            <dl>
              <dt>Tiền xe của từng vựa</dt>
              <dd>Tiền xe được chia theo chi phí đi riêng của từng vựa. Chẳng hạn, nếu tiền thuê xe riêng của bạn chiếm một phần ba tổng cước đi riêng của cả nhóm, bạn trả một phần ba tiền xe chung.</dd>
              <dt>Phí dịch vụ</dt>
              <dd>UglyFruit dự kiến thu 25–30% số tiền vựa tiết kiệm được. Nếu đã đi ghép, vựa dùng mức cước đang trả để tính khoản tiết kiệm.</dd>
              <dt>Thanh toán</dt>
              <dd>Vựa trả tiền xe trực tiếp cho nhà xe. Phí dịch vụ của UglyFruit là khoản riêng.</dd>
            </dl>
          </div>
        </div>
      </section>
    </>
  );
}

export function JoinNetwork() {
  return (
    <section id="tham-gia" className="join-network">
      <div className="freight-wrap join-layout">
        <div>
          <p className="eyebrow">Tạo tài khoản</p>
          <h2><span className="type-mask"><span>Bạn gửi xoài</span></span> <span className="type-mask"><span><em>hay nhận xoài?</em></span></span></h2>
        </div>
        <figure className="cutout-art join-photo">
          <Image
            src="/cutout-ripe.webp"
            alt="Cụm xoài chín vàng tươi kèm lá xanh"
            width={933}
            height={553}
            loading="eager"
            sizes="(max-width: 800px) 86vw, 410px"
          />
        </figure>
        <RegistrationLinks descriptions />
      </div>
    </section>
  );
}
