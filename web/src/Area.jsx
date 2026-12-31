import { useEffect, useState } from 'react'
import { supabase } from './supabase'

export default function Area({ admin }) {
  const [areas, setAreas] = useState([])
  const [pesan, setPesan] = useState('')

  async function muat() {
    const { data, error } = await supabase
      .from('area_parkir')
      .select('kode_area, nama, kapasitas, slot_parkir(id, nomor_slot, status)')
      .order('kode_area')
    if (error) return setPesan(error.message)
    setAreas(data)
  }

  useEffect(() => { muat() }, [])

  async function jalankan(query) {
    const { error } = await query
    if (error?.code === '23503') setPesan('Tidak bisa dihapus: sudah dipakai dalam transaksi')
    else setPesan(error ? error.message : 'Berhasil')
    muat()
  }

  function simpanArea(e) {
    e.preventDefault()
    const isi = Object.fromEntries(new FormData(e.target))
    const lama = areas.find(a => a.kode_area === isi.kode_area)
    if (lama && lama.slot_parkir.length > Number(isi.kapasitas))
      return setPesan('Kapasitas tidak boleh kurang dari jumlah slot')
    jalankan(supabase.from('area_parkir').upsert(isi))
    e.target.reset()
  }

  function tambahSlot(e, kode_area) {
    e.preventDefault()
    const isi = Object.fromEntries(new FormData(e.target))
    jalankan(supabase.from('slot_parkir').insert({ kode_area, ...isi }))
    e.target.reset()
  }

  const hapus = (tabel, kolom, nilai) => {
    jalankan(supabase.from(tabel).delete().eq(kolom, nilai))
  }

  return (
    <section>
      <h3>Area dan Slot Parkir</h3>
      {admin && (
        <>
          <form onSubmit={simpanArea}>
            <input name="kode_area" placeholder="Kode (A)" required />
            <input name="nama" placeholder="Nama area" required />
            <input name="kapasitas" type="number" min="1" placeholder="Kapasitas" required />
            <button>Simpan area</button>
          </form>
          <p><small>Untuk mengubah area, isi ulang dengan kode yang sama.</small></p>
        </>
      )}
      <p>{pesan}</p>
      {areas.map(a => (
        <div key={a.kode_area}>
          <h4>
            {a.kode_area} - {a.nama}{' '}
            {admin && <button onClick={() => hapus('area_parkir', 'kode_area', a.kode_area)}>Hapus area</button>}
          </h4>
          <p>
            Kosong: {a.slot_parkir.filter(s => s.status === 'kosong').length},
            Terisi: {a.slot_parkir.filter(s => s.status === 'terisi').length},
            Kapasitas: {a.kapasitas}
          </p>
          {a.slot_parkir.map(s => (
            <p key={s.id}>
              {s.nomor_slot} ({s.status}){' '}
{admin && <button onClick={() => { const nomor_slot = prompt('Nomor slot baru', s.nomor_slot); if (nomor_slot) jalankan(supabase.from('slot_parkir').update({ nomor_slot }).eq('id', s.id)) }}>Ubah</button>}{' '}
              {admin && <button onClick={() => hapus('slot_parkir', 'id', s.id)}>Hapus</button>}
            </p>
          ))}
          {admin && (
            <form onSubmit={e => tambahSlot(e, a.kode_area)}>
              <input name="nomor_slot" placeholder="Nomor slot (A-01)" required />
              <button>Tambah slot</button>
            </form>
          )}
        </div>
      ))}
    </section>
  )
}