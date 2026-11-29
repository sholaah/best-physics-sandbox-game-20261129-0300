// Bengkel Rakit Kali Code — the five named people of the riverside workshop.
// Each one hands the player their challenges and reacts in short story
// beats shown on the level card and the win banner.
export const CHARACTERS = [
  {
    id: 'darno', name: 'Pak Tukang Darno', role: 'Mandor Bengkel',
    color: '#7c5227', hat: 'cap',
    intro: '“Kayu yang baik tidak pernah berbohong, Nak. Kalau goyah, itu tandanya sambunganmu belum jujur.”',
    win: '“Nah, begitu! Jembatan yang bagus itu yang diam saja walau diinjak.”',
    lose: '“Tidak apa. Bongkar, pelajari retaknya, rakit lagi.”',
  },
  {
    id: 'sari', name: 'Mbok Sari', role: 'Penjual Jamu',
    color: '#8e44ad', hat: 'bun',
    intro: '“Jamu saya pahit, tapi telur saya jangan sampai pecah. Tolong jaga ya, Nak.”',
    win: '“Alhamdulillah! Nanti Mbok traktir jamu kunyit asam.”',
    lose: '“Aduh, telurnya... ya sudah, besok Mbok bawa telur lagi.”',
  },
  {
    id: 'raka', name: 'Raka', role: 'Anak Magang',
    color: '#e67e22', hat: 'hair',
    intro: '“Aku sudah siapkan roketnya! Tinggal... eh, jangan meledak di bengkel ya?”',
    win: '“WAAA! Berhasil! Aku yang pertama tahu!”',
    lose: '“Hampir! Sedikit lagi, ayo coba lagi!”',
  },
  {
    id: 'sinta', name: 'Sinta', role: 'Insinyur Muda',
    color: '#2471a3', hat: 'helmet',
    intro: '“Fisika itu jujur: gaya, massa, dan sambungan. Hitung dulu, baru rakit.”',
    win: '“Perhitungannya tepat. Bagus sekali.”',
    lose: '“Datanya menarik. Mari kita lihat di mana gayanya lolos.”',
  },
  {
    id: 'joyo', name: 'Mbah Joyo', role: 'Sesepuh Kali Code',
    color: '#6c757d', hat: 'blangkon',
    intro: '“Kali Code sudah melihat seribu rakit. Yang bertahan hanya yang dibangun dengan sabar.”',
    win: '“Kali ini Kali Code tersenyum padamu.”',
    lose: '“Sungai tidak pernah marah. Ia hanya mengajar.”',
  },
];

export function characterById(id) {
  return CHARACTERS.find((c) => c.id === id) || CHARACTERS[0];
}
