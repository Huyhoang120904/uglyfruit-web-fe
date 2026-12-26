import type {
  GradingCardRead,
  LotDetailRead,
  LotRead,
} from "@/features/lots/types";

const DEMO_LOT_RECORDS: LotDetailRead[] = [
  {
    id: "01950f40-1c1a-7001-8000-000000000001",
    lot_code: "LOT-DN-20261226-001",
    public_ulid: "01KDX2M6V8P4R9N3T7Q1W5Y2B0",
    draft_id: "01950f40-1c1a-7101-8000-000000000001",
    cultivar: "xoai_keo",
    farm_name: "HTX Xuân Lộc",
    province: "Đồng Nai",
    harvest_date: "2026-12-26",
    declared_weight_kg: 850,
    available_weight_kg: 320,
    crates_total: 42,
    status: "partially_allocated",
    notes: "Thu hoạch sáng sớm tại Xuân Lộc. Vỏ rám nắng nhẹ, thịt chắc.",
    created_at: "2026-12-26T00:30:00Z",
    updated_at: "2026-12-26T02:10:00Z",
    latest_grading_card: {
      id: "01950f40-2a01-7001-8000-000000000002",
      lot_id: "01950f40-1c1a-7001-8000-000000000001",
      revision: 2,
      status: "signed",
      crates_sampled: 5,
      fruits_inspected: 60,
      low_sample_power: false,
      visual_assessment: {
        source_type: "ai_vision",
        model_version: "yolo11s-mango-v0.4",
        surface_defect_pct: 14.2,
        color_index: "Vàng xanh đều (L* 61.4)",
        uniformity_grade: "B-Industrial",
        summary: "Vết sẹo vỏ khô < 15% diện tích, không phát hiện thối nhũn.",
      },
      physical_measurements: [
        {
          metric: "Độ ngọt (°Brix)",
          value: 13.8,
          unit: "°Brix",
          source_type: "instrument",
          device_id: "ATAGO-PAL-1 #04",
          measured_at: "2026-12-26T01:45:00Z",
        },
        {
          metric: "Độ cứng thịt quả",
          value: 5.4,
          unit: "kg/cm²",
          source_type: "instrument",
          device_id: "GY-4 Penetrometer #02",
          measured_at: "2026-12-26T01:52:00Z",
        },
      ],
      factory_spec_evaluation: [
        {
          factory_code: "NM-PUREE-BD",
          factory_name: "Nhà máy Puree Bình Dương",
          line: "Puree",
          status: "eligible",
          reason: "Đạt °Brix ≥ 12.5 và không có vết thối mềm.",
          missing_metrics: [],
          min_brix: 12.5,
        },
        {
          factory_code: "NM-JUICE-LA",
          factory_name: "Nhà máy Nước ép Long An",
          line: "Nước ép",
          status: "eligible",
          reason: "Đủ độ ngọt và tỷ lệ thịt quả ước tính 68%.",
          missing_metrics: [],
          min_brix: 12.0,
        },
        {
          factory_code: "NM-DRY-DN",
          factory_name: "Nhà máy Sấy dẻo Đồng Nai",
          line: "Sấy dẻo",
          status: "awaiting_measurement",
          reason: "Chờ đo độ cứng lại bằng Penetrometer trước 13:00.",
          missing_metrics: ["Độ cứng lô sau ủ"],
          min_brix: 13.5,
        },
      ],
      reviewer_name: "Nguyễn Minh Tâm",
      signed_at: "2026-12-26T02:08:00Z",
      card_sha256:
        "a7f4e91c38d2b6509f1c44a8e72b19d0f6e3a218c9b4d70e5f1a3c8d6e2b94c1",
      created_at: "2026-12-26T01:55:00Z",
    },
    grading_cards: [
      {
        id: "01950f40-2a01-7001-8000-000000000002",
        lot_id: "01950f40-1c1a-7001-8000-000000000001",
        revision: 2,
        status: "signed",
        crates_sampled: 5,
        fruits_inspected: 60,
        low_sample_power: false,
        visual_assessment: {
          source_type: "ai_vision",
          model_version: "yolo11s-mango-v0.4",
          surface_defect_pct: 14.2,
          color_index: "Vàng xanh đều (L* 61.4)",
          uniformity_grade: "B-Industrial",
          summary: "Vết sẹo vỏ khô < 15% diện tích, không phát hiện thối nhũn.",
        },
        physical_measurements: [
          {
            metric: "Độ ngọt (°Brix)",
            value: 13.8,
            unit: "°Brix",
            source_type: "instrument",
            device_id: "ATAGO-PAL-1 #04",
            measured_at: "2026-12-26T01:45:00Z",
          },
          {
            metric: "Độ cứng thịt quả",
            value: 5.4,
            unit: "kg/cm²",
            source_type: "instrument",
            device_id: "GY-4 Penetrometer #02",
            measured_at: "2026-12-26T01:52:00Z",
          },
        ],
        factory_spec_evaluation: [
          {
            factory_code: "NM-PUREE-BD",
            factory_name: "Nhà máy Puree Bình Dương",
            line: "Puree",
            status: "eligible",
            reason: "Đạt °Brix ≥ 12.5 và không có vết thối mềm.",
            missing_metrics: [],
            min_brix: 12.5,
          },
          {
            factory_code: "NM-JUICE-LA",
            factory_name: "Nhà máy Nước ép Long An",
            line: "Nước ép",
            status: "eligible",
            reason: "Đủ độ ngọt và tỷ lệ thịt quả ước tính 68%.",
            missing_metrics: [],
            min_brix: 12.0,
          },
          {
            factory_code: "NM-DRY-DN",
            factory_name: "Nhà máy Sấy dẻo Đồng Nai",
            line: "Sấy dẻo",
            status: "awaiting_measurement",
            reason: "Chờ đo độ cứng lại bằng Penetrometer trước 13:00.",
            missing_metrics: ["Độ cứng lô sau ủ"],
            min_brix: 13.5,
          },
        ],
        reviewer_name: "Nguyễn Minh Tâm",
        signed_at: "2026-12-26T02:08:00Z",
        card_sha256:
          "a7f4e91c38d2b6509f1c44a8e72b19d0f6e3a218c9b4d70e5f1a3c8d6e2b94c1",
        created_at: "2026-12-26T01:55:00Z",
      },
      {
        id: "01950f40-2a01-7001-8000-000000000001",
        lot_id: "01950f40-1c1a-7001-8000-000000000001",
        revision: 1,
        status: "superseded",
        crates_sampled: 3,
        fruits_inspected: 36,
        low_sample_power: true,
        visual_assessment: {
          source_type: "ai_vision",
          model_version: "yolo11s-mango-v0.4",
          surface_defect_pct: 15.1,
          color_index: "Vàng xanh",
          uniformity_grade: "B-Industrial",
          summary: "Bản sơ bộ khi mới nhập sọt, mẫu chưa đủ n=48.",
        },
        physical_measurements: [
          {
            metric: "Độ ngọt (°Brix)",
            value: 13.5,
            unit: "°Brix",
            source_type: "qa",
            measured_at: "2026-12-26T00:55:00Z",
          },
        ],
        factory_spec_evaluation: [
          {
            factory_code: "NM-PUREE-BD",
            factory_name: "Nhà máy Puree Bình Dương",
            line: "Puree",
            status: "awaiting_measurement",
            reason: "Chờ bổ sung đủ số lượng mẫu kiểm định n ≥ 48.",
            missing_metrics: ["Kiểm mẫu bổ sung"],
            min_brix: 12.5,
          },
        ],
        reviewer_name: "Nguyễn Minh Tâm",
        signed_at: "2026-12-26T01:02:00Z",
        card_sha256:
          "4c82b19d7e03f61a55c8d209a4b7e1f83c65d902b7a4e18f5c3d906a2e8b4712",
        created_at: "2026-12-26T00:50:00Z",
      },
    ],
  },
  {
    id: "01950f40-1c1a-7001-8000-000000000002",
    lot_code: "LOT-TG-20261226-002",
    public_ulid: "01KDX3A9H2M7K4V1N8P5Q0R6T3",
    draft_id: "01950f40-1c1a-7101-8000-000000000002",
    cultivar: "xoai_dai_loan",
    farm_name: "HTX Mỹ Xương",
    province: "Tiền Giang",
    harvest_date: "2026-12-26",
    declared_weight_kg: 620,
    available_weight_kg: 210,
    crates_total: 31,
    status: "graded",
    notes: "Quả size lớn nhưng vết xước cơ học do gió mùa. Đủ chuẩn cả 3 xưởng.",
    created_at: "2026-12-26T01:00:00Z",
    updated_at: "2026-12-26T02:20:00Z",
    latest_grading_card: {
      id: "01950f40-2a02-7001-8000-000000000001",
      lot_id: "01950f40-1c1a-7001-8000-000000000002",
      revision: 1,
      status: "signed",
      crates_sampled: 6,
      fruits_inspected: 60,
      low_sample_power: false,
      visual_assessment: {
        source_type: "ai_vision",
        model_version: "yolo11s-mango-v0.4",
        surface_defect_pct: 18.6,
        color_index: "Xanh sáng (L* 56.2)",
        uniformity_grade: "B-Industrial",
        summary: "Xước vỏ nông do ma sát cành, thịt quả nguyên vẹn.",
      },
      physical_measurements: [
        {
          metric: "Độ ngọt (°Brix)",
          value: 14.2,
          unit: "°Brix",
          source_type: "instrument",
          device_id: "ATAGO-PAL-1 #01",
          measured_at: "2026-12-26T02:05:00Z",
        },
        {
          metric: "Độ cứng thịt quả",
          value: 6.1,
          unit: "kg/cm²",
          source_type: "instrument",
          device_id: "GY-4 Penetrometer #01",
          measured_at: "2026-12-26T02:10:00Z",
        },
      ],
      factory_spec_evaluation: [
        {
          factory_code: "NM-PUREE-BD",
          factory_name: "Nhà máy Puree Bình Dương",
          line: "Puree",
          status: "eligible",
          reason: "Độ ngọt 14.2 °Brix vượt ngưỡng, phù hợp phối trộn puree.",
          missing_metrics: [],
          min_brix: 12.5,
        },
        {
          factory_code: "NM-JUICE-LA",
          factory_name: "Nhà máy Nước ép Long An",
          line: "Nước ép",
          status: "eligible",
          reason: "Đạt đầy đủ tiêu chuẩn thu mua nước ép.",
          missing_metrics: [],
          min_brix: 12.0,
        },
        {
          factory_code: "NM-DRY-DN",
          factory_name: "Nhà máy Sấy dẻo Đồng Nai",
          line: "Sấy dẻo",
          status: "eligible",
          reason: "Độ cứng 6.1 kg/cm² phù hợp cắt lát sấy dẻo.",
          missing_metrics: [],
          min_brix: 13.5,
        },
      ],
      reviewer_name: "Trần Quốc Bảo",
      signed_at: "2026-12-26T02:18:00Z",
      card_sha256:
        "9f21d6b8e4a037c51982fd4a6b30e5c192d74f8a10c3e6b529d18a4f7c0e3b25",
      created_at: "2026-12-26T02:12:00Z",
    },
  },
  {
    id: "01950f40-1c1a-7001-8000-000000000003",
    lot_code: "LOT-DN-20261226-003",
    public_ulid: "01KDX4B1K9N3M2V7R6P0W8Y4C5",
    draft_id: "01950f40-1c1a-7101-8000-000000000003",
    cultivar: "xoai_keo",
    farm_name: "Vườn Định Quán",
    province: "Đồng Nai",
    harvest_date: "2026-12-25",
    declared_weight_kg: 380,
    available_weight_kg: 0,
    crates_total: 19,
    status: "fully_allocated",
    notes: "Quả chín nhanh, ưu tiên xuất gấp vào chuyến xe 2 tấn 60C-482.19 đi Puree.",
    created_at: "2026-12-25T15:20:00Z",
    updated_at: "2026-12-26T01:40:00Z",
    latest_grading_card: {
      id: "01950f40-2a03-7001-8000-000000000001",
      lot_id: "01950f40-1c1a-7001-8000-000000000003",
      revision: 1,
      status: "signed",
      crates_sampled: 4,
      fruits_inspected: 60,
      low_sample_power: false,
      visual_assessment: {
        source_type: "ai_vision",
        model_version: "yolo11s-mango-v0.4",
        surface_defect_pct: 17.5,
        color_index: "Vàng sẫm chín nhanh",
        uniformity_grade: "B-Industrial",
        summary: "Chín rộ nhanh, không thích hợp sấy lát nhưng rất hợp puree/ép.",
      },
      physical_measurements: [
        {
          metric: "Độ ngọt (°Brix)",
          value: 13.1,
          unit: "°Brix",
          source_type: "instrument",
          device_id: "ATAGO-PAL-1 #04",
          measured_at: "2026-12-26T01:28:00Z",
        },
        {
          metric: "Độ cứng thịt quả",
          value: 3.1,
          unit: "kg/cm²",
          source_type: "instrument",
          device_id: "GY-4 Penetrometer #02",
          measured_at: "2026-12-26T01:33:00Z",
        },
      ],
      factory_spec_evaluation: [
        {
          factory_code: "NM-PUREE-BD",
          factory_name: "Nhà máy Puree Bình Dương",
          line: "Puree",
          status: "eligible",
          reason: "Đạt chuẩn puree, cần đưa vào nghiền trong 6 giờ tới.",
          missing_metrics: [],
          min_brix: 12.5,
        },
        {
          factory_code: "NM-JUICE-LA",
          factory_name: "Nhà máy Nước ép Long An",
          line: "Nước ép",
          status: "eligible",
          reason: "Độ ngọt 13.1 °Brix phù hợp ép cô đặc.",
          missing_metrics: [],
          min_brix: 12.0,
        },
        {
          factory_code: "NM-DRY-DN",
          factory_name: "Nhà máy Sấy dẻo Đồng Nai",
          line: "Sấy dẻo",
          status: "ineligible",
          reason: "Quá chín (3.1 kg/cm²), không giữ được cấu trúc lát sấy.",
          missing_metrics: [],
          min_brix: 13.5,
        },
      ],
      reviewer_name: "Nguyễn Minh Tâm",
      signed_at: "2026-12-26T01:38:00Z",
      card_sha256:
        "7b4d2e91f0a6c3582d14be67f9a0c321d8e5f4b7a2c90e61d3f8a4b2c7e09d54",
      created_at: "2026-12-26T01:30:00Z",
    },
  },
  {
    id: "01950f40-1c1a-7001-8000-000000000004",
    lot_code: "LOT-TG-20261226-004",
    public_ulid: "01KDX1P7R4T9W2N5K8M3Q6V0D1",
    draft_id: "01950f40-1c1a-7101-8000-000000000004",
    cultivar: "xoai_dai_loan",
    farm_name: "HTX Cái Bè",
    province: "Tiền Giang",
    harvest_date: "2026-12-26",
    declared_weight_kg: 530,
    available_weight_kg: 530,
    crates_total: 27,
    status: "awaiting_qa",
    notes: "Bản kiểm mẫu nháp mới có 24/60 quả. Cần kiểm bổ sung trước khi ký.",
    created_at: "2026-12-26T01:15:00Z",
    updated_at: "2026-12-26T02:25:00Z",
    latest_grading_card: {
      id: "01950f40-2a04-7001-8000-000000000001",
      lot_id: "01950f40-1c1a-7001-8000-000000000004",
      revision: 1,
      status: "draft",
      crates_sampled: 2,
      fruits_inspected: 24,
      low_sample_power: true,
      visual_assessment: {
        source_type: "ai_vision",
        model_version: "yolo11s-mango-v0.4",
        surface_defect_pct: 15.8,
        color_index: "Xanh sáng hơi rám",
        uniformity_grade: "B-Industrial (Sơ bộ)",
        summary: "Số lượng mẫu chưa đủ n=48, kết quả có độ tin cậy thấp.",
      },
      physical_measurements: [
        {
          metric: "Độ ngọt (°Brix)",
          value: 12.9,
          unit: "°Brix",
          source_type: "instrument",
          device_id: "ATAGO-PAL-1 #02",
          measured_at: "2026-12-26T02:15:00Z",
        },
      ],
      factory_spec_evaluation: [
        {
          factory_code: "NM-PUREE-BD",
          factory_name: "Nhà máy Puree Bình Dương",
          line: "Puree",
          status: "ineligible",
          reason: "Thiếu mẫu kiểm định (n=24/60), chưa thể phát hành chuẩn Puree.",
          missing_metrics: ["Kiểm mẫu bổ sung"],
          min_brix: 12.5,
        },
        {
          factory_code: "NM-JUICE-LA",
          factory_name: "Nhà máy Nước ép Long An",
          line: "Nước ép",
          status: "ineligible",
          reason: "Thiếu mẫu kiểm định (n=24/60), chưa đủ lực thống kê.",
          missing_metrics: ["Kiểm mẫu bổ sung"],
          min_brix: 12.0,
        },
        {
          factory_code: "NM-DRY-DN",
          factory_name: "Nhà máy Sấy dẻo Đồng Nai",
          line: "Sấy dẻo",
          status: "awaiting_measurement",
          reason: "Chờ đo độ cứng bằng Penetrometer và bổ sung mẫu.",
          missing_metrics: ["Độ cứng thịt quả"],
          min_brix: 13.5,
        },
      ],
      reviewer_name: null,
      signed_at: null,
      card_sha256: null,
      created_at: "2026-12-26T02:20:00Z",
    },
  },
  {
    id: "01950f40-1c1a-7001-8000-000000000005",
    lot_code: "LOT-DN-20261226-005",
    public_ulid: "01KDX5Q2M8K1V9N4P7R3T6W0F8",
    draft_id: "01950f40-1c1a-7101-8000-000000000005",
    cultivar: "xoai_keo",
    farm_name: "Vườn Long Khánh",
    province: "Đồng Nai",
    harvest_date: "2026-12-25",
    declared_weight_kg: 490,
    available_weight_kg: 448,
    crates_total: 25,
    status: "graded",
    notes: "Cân cổng chênh lệch -42 kg so với khai báo. Độ ngọt dưới chuẩn Puree, đang đề xuất hạ giá 10% đi Nước ép.",
    created_at: "2026-12-25T18:00:00Z",
    updated_at: "2026-12-26T02:30:00Z",
    latest_grading_card: {
      id: "01950f40-2a05-7001-8000-000000000001",
      lot_id: "01950f40-1c1a-7001-8000-000000000005",
      revision: 1,
      status: "signed",
      crates_sampled: 4,
      fruits_inspected: 60,
      low_sample_power: false,
      visual_assessment: {
        source_type: "qa",
        surface_defect_pct: 23.4,
        color_index: "Vàng nhạt, nám vỏ",
        uniformity_grade: "C-Discount",
        summary: "Độ ngọt thấp 11.4 °Brix, phù hợp phương án thương lượng hạ giá.",
      },
      physical_measurements: [
        {
          metric: "Độ ngọt (°Brix)",
          value: 11.4,
          unit: "°Brix",
          source_type: "instrument",
          device_id: "ATAGO-PAL-1 #04",
          measured_at: "2026-12-26T02:00:00Z",
        },
        {
          metric: "Độ cứng thịt quả",
          value: 4.1,
          unit: "kg/cm²",
          source_type: "instrument",
          device_id: "GY-4 Penetrometer #01",
          measured_at: "2026-12-26T02:06:00Z",
        },
      ],
      factory_spec_evaluation: [
        {
          factory_code: "NM-PUREE-BD",
          factory_name: "Nhà máy Puree Bình Dương",
          line: "Puree",
          status: "ineligible",
          reason: "Dưới Brix chuẩn Puree (11.4 < 12.5 °Brix).",
          missing_metrics: [],
          min_brix: 12.5,
        },
        {
          factory_code: "NM-JUICE-LA",
          factory_name: "Nhà máy Nước ép Long An",
          line: "Nước ép",
          status: "awaiting_measurement",
          reason: "Đề xuất hạ giá 10% do độ ngọt thấp hơn chuẩn 0.6 °Brix.",
          missing_metrics: [],
          min_brix: 12.0,
        },
        {
          factory_code: "NM-DRY-DN",
          factory_name: "Nhà máy Sấy dẻo Đồng Nai",
          line: "Sấy dẻo",
          status: "ineligible",
          reason: "Không đạt cả độ ngọt lẫn độ cứng sấy dẻo.",
          missing_metrics: [],
          min_brix: 13.5,
        },
      ],
      reviewer_name: "Lê Thị Hồng Nhung",
      signed_at: "2026-12-26T02:28:00Z",
      card_sha256:
        "3e70a5c91f4d82b60e9a1c5f7b3d28e4a60c9f1d5e8b24a7c3f0e6b91d4a82e7",
      created_at: "2026-12-26T02:18:00Z",
    },
  },
  {
    id: "01950f40-1c1a-7001-8000-000000000006",
    lot_code: "LOT-TG-20261226-006",
    public_ulid: "01KDX6T8R2M5P1N9V4K7Q3W2H6",
    draft_id: "01950f40-1c1a-7101-8000-000000000006",
    cultivar: "xoai_keo",
    farm_name: "HTX Cai Lậy",
    province: "Tiền Giang",
    harvest_date: "2026-12-26",
    declared_weight_kg: 550,
    available_weight_kg: 410,
    crates_total: 28,
    status: "partially_allocated",
    notes: "Chất lượng ổn định, chờ bổ sung đo độ cứng cho phân luồng Sấy dẻo.",
    created_at: "2026-12-26T02:00:00Z",
    updated_at: "2026-12-26T02:40:00Z",
    latest_grading_card: {
      id: "01950f40-2a06-7001-8000-000000000001",
      lot_id: "01950f40-1c1a-7001-8000-000000000006",
      revision: 1,
      status: "signed",
      crates_sampled: 5,
      fruits_inspected: 60,
      low_sample_power: false,
      visual_assessment: {
        source_type: "ai_vision",
        model_version: "yolo11s-mango-v0.4",
        surface_defect_pct: 13.5,
        color_index: "Vàng xanh tươi",
        uniformity_grade: "B-Industrial",
        summary: "Đồng đều cao, đủ chuẩn Puree và Nước ép.",
      },
      physical_measurements: [
        {
          metric: "Độ ngọt (°Brix)",
          value: 13.5,
          unit: "°Brix",
          source_type: "instrument",
          device_id: "ATAGO-PAL-1 #01",
          measured_at: "2026-12-26T02:22:00Z",
        },
      ],
      factory_spec_evaluation: [
        {
          factory_code: "NM-PUREE-BD",
          factory_name: "Nhà máy Puree Bình Dương",
          line: "Puree",
          status: "eligible",
          reason: "Đạt °Brix 13.5 ≥ 12.5.",
          missing_metrics: [],
          min_brix: 12.5,
        },
        {
          factory_code: "NM-JUICE-LA",
          factory_name: "Nhà máy Nước ép Long An",
          line: "Nước ép",
          status: "eligible",
          reason: "Đủ chuẩn dây chuyền nước ép.",
          missing_metrics: [],
          min_brix: 12.0,
        },
        {
          factory_code: "NM-DRY-DN",
          factory_name: "Nhà máy Sấy dẻo Đồng Nai",
          line: "Sấy dẻo",
          status: "awaiting_measurement",
          reason: "Chờ đo độ cứng thịt quả trước khi xuất.",
          missing_metrics: ["Độ cứng thịt quả"],
          min_brix: 13.5,
        },
      ],
      reviewer_name: "Trần Quốc Bảo",
      signed_at: "2026-12-26T02:35:00Z",
      card_sha256:
        "5c91f2a48d7b36e0c512a9d4f7b8e301a4c6d92f8b5e10a7c4d3f6b9e2a8c170",
      created_at: "2026-12-26T02:25:00Z",
    },
  },
];

// Bản sao bộ nhớ chỉ dùng trong phiên preview offline khi FastAPI chưa chạy
let demoStore: LotDetailRead[] = structuredClone(DEMO_LOT_RECORDS);

function toLotRead(record: LotDetailRead): LotRead {
  return {
    id: record.id,
    lot_code: record.lot_code,
    public_ulid: record.public_ulid,
    draft_id: record.draft_id,
    cultivar: record.cultivar,
    farm_name: record.farm_name,
    province: record.province,
    harvest_date: record.harvest_date,
    declared_weight_kg: record.declared_weight_kg,
    available_weight_kg: record.available_weight_kg,
    crates_total: record.crates_total,
    status: record.status,
    latest_grading_card: record.latest_grading_card,
    notes: record.notes,
    created_at: record.created_at,
    updated_at: record.updated_at,
  };
}

export function getDemoLots(params?: {
  status?: string;
  cultivar?: string;
  search?: string;
}): LotRead[] {
  const status = params?.status && params.status !== "all" ? params.status : "";
  const cultivar =
    params?.cultivar && params.cultivar !== "all" ? params.cultivar : "";
  const search = (params?.search ?? "").trim().toLowerCase();

  return demoStore
    .filter((lot) => {
      if (status && lot.status !== status) return false;
      if (cultivar && lot.cultivar !== cultivar) return false;
      if (search) {
        const haystack =
          `${lot.lot_code} ${lot.farm_name} ${lot.province} ${lot.public_ulid}`.toLowerCase();
        if (!haystack.includes(search)) return false;
      }
      return true;
    })
    .map(toLotRead);
}

export function getDemoLotDetail(lotId: string): LotDetailRead | undefined {
  return demoStore.find((lot) => lot.id === lotId);
}

export function createDemoLot(payload: {
  draft_id: string;
  cultivar: LotRead["cultivar"];
  farm_name: string;
  province: string;
  harvest_date: string;
  declared_weight_kg: number;
  crates_total: number;
  notes?: string;
}): LotRead {
  const existing = demoStore.find((lot) => lot.draft_id === payload.draft_id);
  if (existing) {
    return toLotRead(existing);
  }

  const now = new Date().toISOString();
  const id = crypto.randomUUID();
  const seq = String(demoStore.length + 1).padStart(3, "0");
  const provinceCode =
    payload.province
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^A-Za-z]/g, "")
      .slice(0, 2)
      .toUpperCase() || "VN";
  const dateCompact = payload.harvest_date.replaceAll("-", "");

  const created: LotDetailRead = {
    id,
    lot_code: `LOT-${provinceCode}-${dateCompact}-${seq}`,
    public_ulid: `01DEMO${Date.now().toString(36).toUpperCase().padStart(20, "0")}`.slice(
      0,
      26,
    ),
    draft_id: payload.draft_id,
    cultivar: payload.cultivar,
    farm_name: payload.farm_name,
    province: payload.province,
    harvest_date: payload.harvest_date,
    declared_weight_kg: payload.declared_weight_kg,
    available_weight_kg: payload.declared_weight_kg,
    crates_total: payload.crates_total,
    status: "awaiting_qa",
    notes: payload.notes || null,
    latest_grading_card: null,
    grading_cards: [],
    created_at: now,
    updated_at: now,
  };

  demoStore = [created, ...demoStore];
  return toLotRead(created);
}

export function signDemoGradingCard(
  lotId: string,
  revision: number,
  reviewerName: string,
): GradingCardRead | null {
  const target = demoStore.find((lot) => lot.id === lotId);
  if (!target) return null;

  const cards = target.grading_cards
    ? [...target.grading_cards]
    : target.latest_grading_card
      ? [target.latest_grading_card]
      : [];

  const card = cards.find((item) => item.revision === revision);
  if (!card || card.status === "signed") return null;

  const now = new Date().toISOString();
  const fakeHash = `demo${revision.toString(16)}${Date.now().toString(16)}a7f4e91c38d2b6509f1c44a8e72b19d0f6e3a218c9b4d70e`
    .slice(0, 64)
    .padEnd(64, "0");

  const updatedCards: GradingCardRead[] = cards.map((item) => {
    if (item.revision === revision) {
      return {
        ...item,
        status: "signed",
        reviewer_name: reviewerName,
        signed_at: now,
        card_sha256: fakeHash,
      };
    }
    if (item.status === "signed") {
      return { ...item, status: "superseded" };
    }
    return item;
  });

  const signedCard = updatedCards.find((item) => item.revision === revision) ?? null;
  target.grading_cards = updatedCards;
  target.latest_grading_card = signedCard;
  target.status = "graded";
  target.updated_at = now;

  return signedCard;
}
