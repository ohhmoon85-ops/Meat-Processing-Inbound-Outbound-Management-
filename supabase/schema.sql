-- ============================================================
-- 육가공 입출고 관리시스템 — Supabase PostgreSQL Schema
-- ============================================================

-- UUID 확장
create extension if not exists "uuid-ossp";

-- ──────────────────────────────────────────────────────────
-- ENUM 타입
-- ──────────────────────────────────────────────────────────
create type storage_type as enum ('BEEF_COLD', 'PORK_COLD', 'FROZEN', 'FINISHED');
create type match_status  as enum ('MATCH', 'SHORT', 'OVER', 'PENDING', 'UNREGISTERED');
create type order_status  as enum ('대기', '입고중', '검수완료', '출하완료', '취소');
create type alert_level   as enum ('오류', '경고', '정보');
create type alert_type    as enum ('검수부족', '검수과다', '재고부족', '재고과다', '미등록바코드', '감시중단');
create type alert_status  as enum ('미처리', '확인', '무시', '처리중');
create type loss_reason   as enum ('지방·뼈 제거', '수분증발', '작업손실', '불량폐기', '기타');

-- ──────────────────────────────────────────────────────────
-- 품목 마스터
-- ──────────────────────────────────────────────────────────
create table products (
  id                serial primary key,
  meat_type_id      int            not null,
  cut_id            int            not null,
  code              varchar(30)    not null unique,
  name              varchar(100)   not null,
  meat_type_code    storage_type   not null,
  meat_type_name    varchar(50)    not null,
  cut_name          varchar(50)    not null,
  unit              varchar(10)    not null default 'kg',
  default_loss_rate numeric(5,2)   not null default 0,
  min_stock         numeric(10,2)  not null default 0,
  max_stock         numeric(10,2)  not null default 0,
  is_active         boolean        not null default true,
  created_at        timestamptz    not null default now(),
  updated_at        timestamptz    not null default now()
);

comment on table products is '육가공 품목 마스터 (한우/돼지 부위별)';

-- ──────────────────────────────────────────────────────────
-- 공급업체 바코드 매핑
-- ──────────────────────────────────────────────────────────
create table supplier_barcodes (
  id              serial primary key,
  supplier_name   varchar(100)  not null,
  barcode         varchar(50)   not null,
  product_id      int           not null references products(id) on delete cascade,
  product_name    varchar(100)  not null,
  meat_type_code  storage_type  not null,
  cut_name        varchar(50)   not null,
  created_at      timestamptz   not null default now(),
  unique(supplier_name, barcode)
);

comment on table supplier_barcodes is '공급업체별 바코드 → 품목 매핑 테이블';

-- ──────────────────────────────────────────────────────────
-- 재고 현황
-- ──────────────────────────────────────────────────────────
create table inventory (
  id              serial primary key,
  product_id      int           not null references products(id) on delete cascade unique,
  product_name    varchar(100)  not null,
  meat_type_code  storage_type  not null,
  meat_type_name  varchar(50)   not null,
  cut_name        varchar(50)   not null,
  storage_type    storage_type  not null,
  init_quantity   numeric(10,2) not null default 0,
  quantity        numeric(10,2) not null default 0,
  min_stock       numeric(10,2) not null default 0,
  max_stock       numeric(10,2) not null default 0,
  updated_at      timestamptz   not null default now()
);

comment on table inventory is '품목별 실시간 재고 현황';

-- 재고 업데이트 트리거
create or replace function update_inventory_timestamp()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger trg_inventory_updated_at
  before update on inventory
  for each row execute function update_inventory_timestamp();

-- ──────────────────────────────────────────────────────────
-- 주문 관리
-- ──────────────────────────────────────────────────────────
create table orders (
  id               serial primary key,
  order_date       date           not null,
  delivery_date    date           not null,
  customer_name    varchar(100)   not null,
  status           order_status   not null default '대기',
  notes            text           not null default '',
  total_quantity   numeric(10,2)  not null default 0,
  created_at       timestamptz    not null default now(),
  updated_at       timestamptz    not null default now()
);

create table order_items (
  id              serial primary key,
  order_id        int           not null references orders(id) on delete cascade,
  product_id      int           not null references products(id),
  product_name    varchar(100)  not null,
  meat_type_code  storage_type  not null,
  cut_name        varchar(50)   not null,
  quantity        numeric(10,2) not null,
  scanned_quantity numeric(10,2) not null default 0,
  status          match_status  not null default 'PENDING',
  notes           text          not null default ''
);

comment on table orders     is '납품처별 주문 헤더';
comment on table order_items is '주문 품목 라인 (부위별 수량)';

-- ──────────────────────────────────────────────────────────
-- 입고 (스캔 파일 + 스캔 내역)
-- ──────────────────────────────────────────────────────────
create table inbound_files (
  id           serial primary key,
  filename     varchar(255) not null,
  received_at  timestamptz  not null default now(),
  parsed_count int          not null default 0,
  status       varchar(20)  not null default '처리중'
);

create table inbound_scans (
  id              serial primary key,
  file_id         int           references inbound_files(id) on delete set null,
  scanned_at      date          not null,
  raw_meat_name   varchar(200)  not null default '',
  product_id      int           references products(id) on delete set null,
  product_name    varchar(100)  not null default '',
  meat_type_code  storage_type,
  cut_name        varchar(50)   not null default '',
  quantity        numeric(10,2) not null default 0,
  barcode         varchar(50)   not null default '',
  supplier        varchar(100)  not null default '',
  order_item_id   int           references order_items(id) on delete set null,
  customer_name   varchar(100)  not null default '',
  match_status    match_status  not null default 'PENDING',
  is_edited       boolean       not null default false,
  created_at      timestamptz   not null default now()
);

comment on table inbound_files is '게이트웨이에서 수신한 스캔 파일 목록';
comment on table inbound_scans is '개별 바코드 스캔 내역 (입고 이력)';

-- ──────────────────────────────────────────────────────────
-- 로스 기록
-- ──────────────────────────────────────────────────────────
create table loss_records (
  id              serial primary key,
  product_id      int           not null references products(id),
  product_name    varchar(100)  not null,
  meat_type_code  storage_type  not null,
  cut_name        varchar(50)   not null,
  work_date       date          not null,
  input_quantity  numeric(10,2) not null,
  loss_quantity   numeric(10,2) not null,
  loss_rate       numeric(5,2)  not null,
  loss_reason     loss_reason   not null default '지방·뼈 제거',
  notes           text          not null default '',
  is_edited       boolean       not null default false,
  created_at      timestamptz   not null default now()
);

comment on table loss_records is '작업별 로스(손실) 기록';

-- ──────────────────────────────────────────────────────────
-- 출하 기록
-- ──────────────────────────────────────────────────────────
create table outbound_records (
  id              serial primary key,
  order_item_id   int           references order_items(id) on delete set null,
  product_id      int           not null references products(id),
  product_name    varchar(100)  not null,
  meat_type_code  storage_type  not null,
  cut_name        varchar(50)   not null,
  outbound_date   date          not null,
  customer_name   varchar(100)  not null,
  quantity        numeric(10,2) not null,
  unit_price      numeric(12,0) not null default 0,
  notes           text          not null default '',
  is_confirmed    boolean       not null default false,
  confirmed_at    timestamptz,
  created_at      timestamptz   not null default now()
);

comment on table outbound_records is '납품처 출하 기록 (확정 시 재고 차감)';

-- 출하 확정 트리거 → 재고 자동 차감
create or replace function deduct_inventory_on_confirm()
returns trigger language plpgsql as $$
begin
  if new.is_confirmed = true and old.is_confirmed = false then
    update inventory
      set quantity   = greatest(0, quantity - new.quantity),
          updated_at = now()
      where product_id = new.product_id;
    new.confirmed_at = now();
  end if;
  return new;
end;
$$;

create trigger trg_outbound_confirm
  before update on outbound_records
  for each row execute function deduct_inventory_on_confirm();

-- 로스 기록 생성 트리거 → 재고 차감
create or replace function deduct_inventory_on_loss()
returns trigger language plpgsql as $$
begin
  update inventory
    set quantity   = greatest(0, quantity - new.loss_quantity),
        updated_at = now()
    where product_id = new.product_id;
  return new;
end;
$$;

create trigger trg_loss_deduct
  after insert on loss_records
  for each row execute function deduct_inventory_on_loss();

-- 입고 스캔 생성 트리거 → 재고 증가
create or replace function add_inventory_on_scan()
returns trigger language plpgsql as $$
begin
  if new.product_id is not null then
    update inventory
      set quantity   = quantity + new.quantity,
          updated_at = now()
      where product_id = new.product_id;
  end if;
  return new;
end;
$$;

create trigger trg_inbound_add
  after insert on inbound_scans
  for each row execute function add_inventory_on_scan();

-- ──────────────────────────────────────────────────────────
-- 알림
-- ──────────────────────────────────────────────────────────
create table alerts (
  id              serial primary key,
  alert_type      alert_type    not null,
  level           alert_level   not null,
  message         text          not null,
  reference_id    int,
  reference_type  varchar(50),
  status          alert_status  not null default '미처리',
  handled_at      timestamptz,
  created_at      timestamptz   not null default now()
);

comment on table alerts is '시스템 경보 및 알림 내역';

-- 재고 임계값 초과/미달 자동 알림 트리거
create or replace function check_stock_alerts()
returns trigger language plpgsql as $$
begin
  -- 재고부족
  if new.quantity <= new.min_stock and new.min_stock > 0 then
    insert into alerts(alert_type, level, message, reference_id, reference_type, status)
    values(
      '재고부족', '경고',
      new.product_name || ': 현재고 ' || new.quantity || 'kg, 최소재고 ' || new.min_stock || 'kg (부족)',
      new.id, 'inventory', '미처리'
    );
  end if;
  -- 재고과다
  if new.max_stock > 0 and new.quantity >= new.max_stock then
    insert into alerts(alert_type, level, message, reference_id, reference_type, status)
    values(
      '재고과다', '정보',
      new.product_name || ': 현재고 ' || new.quantity || 'kg, 최대재고 ' || new.max_stock || 'kg (과다)',
      new.id, 'inventory', '미처리'
    );
  end if;
  return new;
end;
$$;

create trigger trg_stock_alert
  after update on inventory
  for each row execute function check_stock_alerts();

-- ──────────────────────────────────────────────────────────
-- 재고 조정 감사 로그
-- ──────────────────────────────────────────────────────────
create table stock_adjustments (
  id             serial primary key,
  product_id     int           not null references products(id),
  product_name   varchar(100)  not null,
  before_qty     numeric(10,2) not null,
  after_qty      numeric(10,2) not null,
  delta          numeric(10,2) not null,
  reason         text          not null default '수기 조정',
  adjusted_by    varchar(100)  not null default 'system',
  created_at     timestamptz   not null default now()
);

comment on table stock_adjustments is '수기 재고 조정 감사 로그';

-- ──────────────────────────────────────────────────────────
-- RLS (Row Level Security) — Supabase Auth 연동 시 활성화
-- ──────────────────────────────────────────────────────────
-- alter table products          enable row level security;
-- alter table inventory         enable row level security;
-- alter table orders            enable row level security;
-- alter table order_items       enable row level security;
-- alter table inbound_files     enable row level security;
-- alter table inbound_scans     enable row level security;
-- alter table loss_records      enable row level security;
-- alter table outbound_records  enable row level security;
-- alter table alerts            enable row level security;
-- alter table supplier_barcodes enable row level security;
-- alter table stock_adjustments enable row level security;

-- 전체 접근 허용 정책 (인증된 사용자)
-- create policy "authenticated_all" on products      for all using (auth.role() = 'authenticated');
-- create policy "authenticated_all" on inventory     for all using (auth.role() = 'authenticated');
-- (나머지 테이블도 동일하게 추가)

-- ──────────────────────────────────────────────────────────
-- 초기 데이터 — 품목 마스터
-- ──────────────────────────────────────────────────────────
insert into products (meat_type_id, cut_id, code, name, meat_type_code, meat_type_name, cut_name, unit, default_loss_rate, min_stock, max_stock) values
  -- 한우냉장
  (1, 1, 'BEEF-TEND', '한우 안심',   'BEEF_COLD', '한우냉장', '안심',   'kg',  8.0, 10, 100),
  (1, 2, 'BEEF-SIRL', '한우 등심',   'BEEF_COLD', '한우냉장', '등심',   'kg',  6.0, 15, 120),
  (1, 3, 'BEEF-STRIP','한우 채끝',   'BEEF_COLD', '한우냉장', '채끝',   'kg',  5.0, 10,  80),
  (1, 4, 'BEEF-BRIS', '한우 양지',   'BEEF_COLD', '한우냉장', '양지',   'kg',  7.0, 20, 150),
  (1, 5, 'BEEF-FLEG', '한우 앞다리', 'BEEF_COLD', '한우냉장', '앞다리', 'kg',  9.0, 15, 120),
  (1, 6, 'BEEF-RIBS', '한우 갈비',   'BEEF_COLD', '한우냉장', '갈비',   'kg', 12.0, 10, 100),
  (1, 7, 'BEEF-SHNK', '한우 사태',   'BEEF_COLD', '한우냉장', '사태',   'kg',  5.0, 10,  80),
  (1, 8, 'BEEF-NECK', '한우 목심',   'BEEF_COLD', '한우냉장', '목심',   'kg',  6.0, 10,  80),
  -- 돼지냉장
  (2, 9,  'PORK-BELL', '돼지 삼겹살', 'PORK_COLD', '돼지냉장', '삼겹살', 'kg',  5.0, 30, 200),
  (2, 10, 'PORK-NECK', '돼지 목살',   'PORK_COLD', '돼지냉장', '목살',   'kg',  4.0, 20, 150),
  (2, 11, 'PORK-FLEG', '돼지 앞다리', 'PORK_COLD', '돼지냉장', '앞다리', 'kg',  8.0, 20, 150),
  (2, 12, 'PORK-BLEG', '돼지 뒷다리', 'PORK_COLD', '돼지냉장', '뒷다리', 'kg',  7.0, 20, 150),
  (2, 13, 'PORK-RIBS', '돼지 갈비',   'PORK_COLD', '돼지냉장', '갈비',   'kg', 10.0, 15, 100),
  (2, 14, 'PORK-SIRL', '돼지 등심',   'PORK_COLD', '돼지냉장', '등심',   'kg',  5.0, 15, 100),
  -- 냉동
  (3, 2,  'FROZ-SIRL', '냉동 등심',   'FROZEN', '냉동', '등심',   'kg', 3.0, 20, 200),
  (3, 9,  'FROZ-BELL', '냉동 삼겹살', 'FROZEN', '냉동', '삼겹살', 'kg', 3.0, 30, 300),
  -- 완제품
  (4, 2,  'DONE-SIRL', '완제품 등심(소분)',   'FINISHED', '완제품', '등심',   'kg', 0, 10,  80),
  (4, 9,  'DONE-BELL', '완제품 삼겹살(소분)', 'FINISHED', '완제품', '삼겹살', 'kg', 0, 20, 150);

-- 초기 재고 (품목 삽입 후 자동으로 맞춰야 함, 예시)
insert into inventory (product_id, product_name, meat_type_code, meat_type_name, cut_name, storage_type, init_quantity, quantity, min_stock, max_stock)
select id, name, meat_type_code, meat_type_name, cut_name, meat_type_code, 0, 0, min_stock, max_stock
from products;

-- 공급업체 바코드 매핑 초기값
insert into supplier_barcodes (supplier_name, barcode, product_id, product_name, meat_type_code, cut_name)
select '고령축산물공판장', '002189156431', id, name, meat_type_code, cut_name from products where code = 'BEEF-SIRL';
insert into supplier_barcodes (supplier_name, barcode, product_id, product_name, meat_type_code, cut_name)
select '고령축산물공판장', '002189156432', id, name, meat_type_code, cut_name from products where code = 'BEEF-TEND';
insert into supplier_barcodes (supplier_name, barcode, product_id, product_name, meat_type_code, cut_name)
select '고령축산물공판장', '002189156440', id, name, meat_type_code, cut_name from products where code = 'BEEF-BRIS';
insert into supplier_barcodes (supplier_name, barcode, product_id, product_name, meat_type_code, cut_name)
select '하나육가공', 'L12603113019030', id, name, meat_type_code, cut_name from products where code = 'PORK-BELL';
insert into supplier_barcodes (supplier_name, barcode, product_id, product_name, meat_type_code, cut_name)
select '하나육가공', 'L12603113019055', id, name, meat_type_code, cut_name from products where code = 'PORK-NECK';

-- ──────────────────────────────────────────────────────────
-- 인덱스
-- ──────────────────────────────────────────────────────────
create index idx_inbound_scans_file_id    on inbound_scans(file_id);
create index idx_inbound_scans_product_id on inbound_scans(product_id);
create index idx_inbound_scans_scanned_at on inbound_scans(scanned_at);
create index idx_order_items_order_id     on order_items(order_id);
create index idx_outbound_date            on outbound_records(outbound_date);
create index idx_outbound_product_id      on outbound_records(product_id);
create index idx_loss_work_date           on loss_records(work_date);
create index idx_alerts_status            on alerts(status);
create index idx_alerts_created_at        on alerts(created_at desc);
create index idx_inventory_product_id     on inventory(product_id);
create index idx_supplier_barcode         on supplier_barcodes(barcode);
