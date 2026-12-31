import { useEffect, useState } from 'react'
import { supabase } from './supabase'

export default function Kendaraan() {
  const [daftar, setDaftar] = useState([])
  const [cari, setCari] = useState('')
  const [pesan, setPesan] = useState('')

  async function muat() {
    const { data, error } = await supabase
      .from('pengguna').select('*, kendaraan(*)').order('nama')
    if (error) return setPesan(error.message)
    setDaftar(data)
  }

  useEffect(() => { muat() }, [])

  async function jalankan(query) {
    const { error } = await query
    setPesan(error?.code === '23503' ? 'Tidak bisa dihapus: sudah dipakai dalam transaksi' : error ? error.message : 'Berhasil')
    muat()
  }

  function simpanPengguna(e) {
    e.preventDefault()
    const isi = Object.fromEntries(new FormData(e.target))
    jalankan(supabase.from('pengguna').upsert(isi, { onConflict: 'nomor_induk' }))
    e.target.reset()
  }

  function simpanKendaraan(e, pengguna_id) {
    e.preventDefault()
    const isi = Object.fromEntries(new FormData(e.target))
    isi.plat_nomor = isi.plat_nomor.trim().toUpperCase()
    jalankan(supabase.from('kendaraan').insert({ ...isi, pengguna_id }))
    e.target.reset()
  }

  const hapus = (tabel, kolom, nilai) => {
    jalankan(supabase.from(tabel).delete().eq(kolom, nilai))
  }

  const tampil = daftar.filter(p =>
    `${p.nama} ${p.nomor_induk} ${p.kendaraan.map(k => k.plat_nomor).join(' ')}`
      .toLowerCase().includes(cari.toLowerCase()))

  return (
    <section>
      <h3>Pengguna dan Kendaraan</h3>
      <form onSubmit={simpanPengguna}>
        <select name="jenis">
          <option value="mahasiswa">Mahasiswa</option>
          <option value="dosen">Dosen</option>
        </select>
        <input name="nomor_induk" placeholder="NIM / NIDN" required />
        <input name="nama" placeholder="Nama" required />
        <input name="no_telepon" placeholder="No. telepon" />
        <input name="prodi_unit" placeholder="Prodi / unit" />
        <button>Simpan</button>
      </form>
      <p><small>Untuk mengubah data, isi ulang dengan NIM/NIDN yang sama.</small></p>
      <input placeholder="Cari nama, NIM, atau plat" value={cari}
        onChange={e => setCari(e.target.value)} />
      <p>{pesan}</p>
      {tampil.map(p => (
        <div key={p.id}>
          <p>
            <b>{p.nama}</b> ({p.jenis}, {p.nomor_induk}){' '}
            <button onClick={() => hapus('pengguna', 'id', p.id)}>Hapus</button>
          </p>
          {p.kendaraan.map(k => (
            <p key={k.plat_nomor}>
              {k.plat_nomor} - {k.jenis} {k.merk}{' '}
<button onClick={() => { const merk = prompt('Merk baru', k.merk); if (merk !== null) jalankan(supabase.from('kendaraan').update({ merk }).eq('plat_nomor', k.plat_nomor)) }}>Ubah merk</button>{' '}
              <button onClick={() => hapus('kendaraan', 'plat_nomor', k.plat_nomor)}>Hapus</button>
            </p>
          ))}
          <form onSubmit={e => simpanKendaraan(e, p.id)}>
            <input name="plat_nomor" placeholder="Plat nomor" required />
            <select name="jenis">
              <option value="motor">Motor</option>
              <option value="mobil">Mobil</option>
            </select>
            <input name="merk" placeholder="Merk" />
            <button>Tambah kendaraan</button>
          </form>
        </div>
      ))}
    </section>
  )
}