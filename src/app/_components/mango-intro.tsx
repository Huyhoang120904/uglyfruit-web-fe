import Image from "next/image";
import Link from "next/link";
import { ArrowDown, ArrowUpRight } from "lucide-react";

export function MangoIntro() {
  return (
    <section className="freight-hero">
      <div className="hero-frame">
        <Image
          src="/cai-be.jpg"
          alt="Chuyển sọt trái cây tại chợ nổi Cái Bè, Tiền Giang"
          fill
          sizes="100vw"
          loading="eager"
          fetchPriority="high"
        />
      </div>
      <div className="freight-copy">
        <p className="eyebrow">Từ nhà vườn đến xưởng chế biến</p>
        <h1><span className="type-mask"><span>Nhiều vựa xoài,</span></span> <span className="type-mask"><span><em>một chuyến xe.</em></span></span></h1>
        <p className="lead">UglyFruit giúp các vựa cùng tuyến thuê chung xe chở xoài về xưởng. Trước khi chốt chuyến, mỗi vựa biết xe đến lúc nào và mình trả bao nhiêu.</p>
        <div className="flex flex-wrap items-center gap-x-7 gap-y-4">
          <Link href="/register" className="freight-action">Tạo tài khoản <ArrowUpRight size={18} /></Link>
          <a href="#quy-trinh" className="inline-flex min-h-11 items-center gap-2 font-semibold journey-link">
            Xem cách ghép xe <ArrowDown size={17} />
          </a>
        </div>
      </div>
      <div className="hero-index">
        <span>Cái Bè · Tiền Giang</span>
        <a href="#doi-tac"><span>01</span> Đối tác</a>
        <a href="#ghep-chuyen"><span>02</span> Ghép chuyến</a>
        <a href="#truy-xuat"><span>03</span> Truy xuất</a>
      </div>
    </section>
  );
}
