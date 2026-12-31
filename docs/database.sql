-- Sistem Pengelolaan Parkir Kampus - Kelompok 2
-- Skema basis data (PostgreSQL di Supabase)
-- Untuk proyek Supabase baru: jalankan sekali di SQL Editor.

create table akun (
  id uuid primary key references auth.users on delete cascade,
  nama text not null,
  peran text not null check (peran in ('admin','petugas'))
);

create table pengguna (
  id bigint generated always as identity primary key,
  jenis text not null check (jenis in ('mahasiswa','dosen')),
  nomor_induk text not null unique,  -- NIM atau NIDN
  nama text not null,
  no_telepon text,
  prodi_unit text
);

create table kendaraan (
  plat_nomor text primary key,
  jenis text not null check (jenis in ('motor','mobil')),
  merk text,
  pengguna_id bigint not null references pengguna
);

create table area_parkir (
  kode_area text primary key,
  nama text not null,
  kapasitas int not null check (kapasitas > 0)
);

create table slot_parkir (
  id bigint generated always as identity primary key,
  kode_area text not null references area_parkir on delete cascade,
  nomor_slot text not null,
  status text not null default 'kosong' check (status in ('kosong','terisi')),
  unique (kode_area, nomor_slot)
);

create table tarif (
  jenis_kendaraan text primary key check (jenis_kendaraan in ('motor','mobil')),
  tarif_per_jam int not null check (tarif_per_jam >= 0),
  tarif_maks_harian int not null check (tarif_maks_harian >= 0)
);

create table transaksi_parkir (
  id bigint generated always as identity primary key,
  plat_nomor text not null references kendaraan,
  slot_id bigint not null references slot_parkir,
  petugas_id uuid not null default auth.uid() references akun,
  waktu_masuk timestamptz not null default now(),
  waktu_keluar timestamptz,
  biaya int
);

-- satu slot dan satu kendaraan hanya boleh punya satu parkir aktif
create unique index on transaksi_parkir (slot_id) where waktu_keluar is null;
create unique index on transaksi_parkir (plat_nomor) where waktu_keluar is null;

-- jumlah slot tidak boleh melebihi kapasitas area
create function cek_kapasitas() returns trigger language plpgsql as $$
begin
  if (select count(*) from slot_parkir where kode_area = new.kode_area)
     >= (select kapasitas from area_parkir where kode_area = new.kode_area) then
    raise exception 'Kapasitas area sudah penuh';
  end if;
  return new;
end $$;
create trigger t_kapasitas before insert on slot_parkir
  for each row execute function cek_kapasitas();

-- status slot berubah otomatis
create function ubah_status_slot() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update slot_parkir
  set status = case when new.waktu_keluar is null then 'terisi' else 'kosong' end
  where id = new.slot_id;
  return new;
end $$;
create trigger t_status_slot after insert or update on transaksi_parkir
  for each row execute function ubah_status_slot();

-- waktu dan biaya ditentukan oleh basis data
create function atur_transaksi() returns trigger
language plpgsql security definer set search_path = public as $$
declare t tarif; jam int;
begin
  if tg_op = 'INSERT' then
    new.waktu_masuk := now(); new.waktu_keluar := null; new.biaya := null;
    return new;
  end if;
  if old.waktu_keluar is not null then
    raise exception 'Transaksi sudah selesai';
  end if;
  new.plat_nomor := old.plat_nomor; new.slot_id := old.slot_id;
  new.waktu_masuk := old.waktu_masuk; new.waktu_keluar := now();
  select tarif.* into t from tarif
    join kendaraan k on k.jenis = tarif.jenis_kendaraan
    where k.plat_nomor = old.plat_nomor;
  jam := greatest(1, ceil(extract(epoch from now() - old.waktu_masuk) / 3600));
  new.biaya := (jam / 24) * least(24 * t.tarif_per_jam, t.tarif_maks_harian)
             + least((jam % 24) * t.tarif_per_jam, t.tarif_maks_harian);
  return new;
end $$;
create trigger t_atur_transaksi before insert or update on transaksi_parkir
  for each row execute function atur_transaksi();

-- keamanan (Row Level Security)
create function peran_saya() returns text
language sql security definer stable set search_path = public as
$$ select peran from akun where id = auth.uid() $$;

do $$
declare t text;
begin
  foreach t in array array['akun','pengguna','kendaraan','area_parkir',
                           'slot_parkir','tarif','transaksi_parkir'] loop
    execute format('alter table %I enable row level security', t);
    execute format('grant select, insert, update, delete on %I to authenticated', t);
    execute format('create policy baca on %I for select to authenticated using (peran_saya() is not null)', t);
    execute format('create policy admin_kelola on %I for all to authenticated using (peran_saya() = ''admin'') with check (peran_saya() = ''admin'')', t);
  end loop;
end $$;

create policy petugas_masuk on transaksi_parkir for insert to authenticated
  with check (peran_saya() = 'petugas');
create policy petugas_keluar on transaksi_parkir for update to authenticated
  using (peran_saya() = 'petugas') with check (peran_saya() = 'petugas');

-- tarif awal
insert into tarif values ('motor', 2000, 10000), ('mobil', 5000, 25000);

-- akun: buat dulu kedua pengguna di Authentication > Users, lalu jalankan ini
insert into akun (id, nama, peran)
select id, 'Admin Parkir', 'admin' from auth.users
where email = 'admin@parkir.test';

insert into akun (id, nama, peran)
select id, 'Petugas Parkir', 'petugas' from auth.users
where email = 'petugas@parkir.test';
