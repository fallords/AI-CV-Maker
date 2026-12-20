/**
 * Example lines for CV descriptions: a small, fixed, offline library of phrase starters
 * with blanks. No AI and no network. A starter never carries a fact or a figure of its
 * own: every detail is a [blank] in square brackets for the person to replace with
 * something true, and the CV checker flags any blank that is left in (see
 * `unfilledBlank` in lib/cv-checks.ts).
 *
 * Starters are keyed by the CV's language (`cv.meta.cvLanguage`), not the interface
 * language, because they become part of the CV. Each language has the same groups with
 * the same number of starters. Work, project and organisation starters begin with an
 * action verb the checker recognises, so they don't trigger "fewActionVerbs".
 */

import type { Language } from "./cv-schema";

/** The fields that offer example lines. */
export const PHRASE_GROUPS = ["experience", "projects", "organizations", "summary"] as const;
export type PhraseGroup = (typeof PHRASE_GROUPS)[number];

export const PHRASES: Record<Language, Record<PhraseGroup, readonly string[]>> = {
  en: {
    experience: [
      "Reduced [process] time by [number]% by [what you changed]",
      "Increased [metric] by [number]% through [action you took]",
      "Led a team of [number] [roles] to deliver [project or outcome]",
      "Managed [budget, accounts or workload] for [team, client or area]",
      "Built [tool, process or product] that helped [who] to [do what]",
      "Collaborated with [teams or people] to [shared goal]",
      "Trained [number] [new starters or colleagues] in [skill or system]",
      "Introduced [new process or tool], which cut [problem] by [number]%",
      "Handled [number] [requests, orders or calls] a [day or week] with [quality measure]",
      "Automated [task] with [tool], saving [amount of time] each [week or month]",
      "Resolved [type of issue] for [customers or users], resulting in [result]",
      "Prepared [reports or documents] on [topic] for [audience]",
    ],
    projects: [
      "Designed and built [what] using [tools or languages]",
      "Developed [feature] that lets [users] [do what]",
      "Researched [topic] and presented the findings to [audience]",
      "Tested [what] with [number] [users or test cases] and fixed [issues]",
      "Collaborated with [number] [teammates] on [part of the project]",
      "Documented [process or code] so that [who] could [do what]",
      "Launched [project] on [platform] for [who] to use",
      "Analysed [data set] to find [insight] for [purpose]",
      "Improved the [speed, accuracy or usability] of [component] by [what you changed]",
      "Planned and ran [event or study] with [number] [participants]",
    ],
    organizations: [
      "Organised [event] for [number] [participants or members]",
      "Coordinated [number] volunteers to [task or goal]",
      "Raised [amount] for [cause] through [activity]",
      "Managed the [budget or schedule] of [event or programme]",
      "Represented [organisation] at [event or meeting]",
      "Recruited [number] new [members or volunteers] through [method]",
      "Mentored [number] [students or members] in [skill or subject]",
      "Promoted [event or cause] on [channels], reaching [audience]",
      "Chaired [meetings or committee] on [topic] and followed up on [decisions]",
      "Supported [community or group] by [what you did] every [week or month]",
    ],
    summary: [
      "[Job title] with [number] years of experience in [field or industry].",
      "Skilled in [two or three key skills], with a focus on [area].",
      "Recent [subject] graduate from [institution], with hands-on experience in [area].",
      "Experienced in [area], including [specific task or tool].",
      "Most recently at [organisation], responsible for [main duties].",
      "Now looking for a [type of role] in [industry or area].",
      "Comfortable working with [tools or methods] and with [kinds of teams or people].",
      "Fluent in [languages] and used to working with [international teams or clients].",
      "Holds [certification or qualification] in [subject].",
    ],
  },
  id: {
    experience: [
      "Mempersingkat waktu [proses] hingga [angka]% dengan [perubahan yang Anda buat]",
      "Meningkatkan [metrik] sebesar [angka]% melalui [langkah yang Anda ambil]",
      "Memimpin tim beranggotakan [angka] [peran] untuk menyelesaikan [proyek atau hasil]",
      "Mengelola [anggaran, akun, atau beban kerja] untuk [tim, klien, atau wilayah]",
      "Membangun [alat, proses, atau produk] yang membantu [siapa] [melakukan apa]",
      "Berkolaborasi dengan [tim atau pihak] untuk [tujuan bersama]",
      "Melatih [angka] [karyawan baru atau rekan kerja] dalam [keahlian atau sistem]",
      "Menerapkan [proses atau alat baru] sehingga [masalah] berkurang [angka]%",
      "Menangani [angka] [permintaan, pesanan, atau panggilan] per [hari atau minggu] dengan [ukuran kualitas]",
      "Mengotomatiskan [tugas] dengan [alat] sehingga menghemat [waktu] setiap [minggu atau bulan]",
      "Menyelesaikan [jenis masalah] yang dihadapi [pelanggan atau pengguna] sehingga [hasil]",
      "Menyusun [laporan atau dokumen] tentang [topik] untuk [pembaca]",
    ],
    projects: [
      "Merancang dan membangun [apa] menggunakan [alat atau bahasa pemrograman]",
      "Mengembangkan [fitur] yang memungkinkan [pengguna] [melakukan apa]",
      "Meneliti [topik] dan mempresentasikan hasilnya kepada [audiens]",
      "Menguji [apa] dengan [angka] [pengguna atau kasus uji] dan memperbaiki [masalah]",
      "Berkolaborasi dengan [angka] [rekan tim] dalam mengerjakan [bagian proyek]",
      "Mendokumentasikan [proses atau kode] agar [siapa] dapat [melakukan apa]",
      "Meluncurkan [proyek] di [platform] untuk digunakan oleh [siapa]",
      "Menganalisis [kumpulan data] untuk menemukan [temuan] bagi [tujuan]",
      "Meningkatkan [kecepatan, akurasi, atau kemudahan penggunaan] [komponen] dengan [perubahan yang Anda buat]",
      "Merencanakan dan menjalankan [acara atau studi] dengan [angka] [peserta]",
    ],
    organizations: [
      "Menyelenggarakan [acara] untuk [angka] [peserta atau anggota]",
      "Mengoordinasikan [angka] relawan untuk [tugas atau tujuan]",
      "Menggalang dana sebesar [jumlah] untuk [tujuan] melalui [kegiatan]",
      "Mengelola [anggaran atau jadwal] [acara atau program]",
      "Mewakili [organisasi] dalam [acara atau pertemuan]",
      "Merekrut [angka] [anggota atau relawan] baru melalui [cara]",
      "Membimbing [angka] [mahasiswa atau anggota] dalam [keahlian atau bidang]",
      "Mempromosikan [acara atau kegiatan] melalui [saluran] dan menjangkau [audiens]",
      "Memimpin [rapat atau komite] tentang [topik] dan menindaklanjuti [keputusan]",
      "Mendukung [komunitas atau kelompok] dengan [apa yang Anda lakukan] setiap [minggu atau bulan]",
    ],
    summary: [
      "[Jabatan] dengan pengalaman [angka] tahun di bidang [bidang atau industri].",
      "Menguasai [dua atau tiga keahlian utama], dengan fokus pada [bidang].",
      "Lulusan [jurusan] dari [institusi] dengan pengalaman praktis di bidang [bidang].",
      "Berpengalaman di bidang [bidang], termasuk [tugas atau alat tertentu].",
      "Terakhir bekerja di [organisasi] dan bertanggung jawab atas [tugas utama].",
      "Saat ini mencari posisi sebagai [jenis posisi] di [industri atau bidang].",
      "Terbiasa bekerja dengan [alat atau metode] dan bersama [jenis tim atau orang].",
      "Fasih berbahasa [bahasa] dan terbiasa bekerja dengan [tim atau klien internasional].",
      "Memiliki [sertifikasi atau kualifikasi] di bidang [subjek].",
    ],
  },
};

/** The starters for one field, in the CV's language. */
export function phrasesFor(group: PhraseGroup, language: Language): readonly string[] {
  return PHRASES[language][group];
}

/**
 * A blank: square brackets around text with at least one letter, on one line. "[1]" (a
 * reference number) isn't a blank, and neither is "[text](link)".
 */
const BLANK = /\[[^[\]\n]*\p{L}[^[\]\n]*\](?!\()/gu;

/** The [blanks] in a text, in order. */
export function findBlanks(text: string): string[] {
  return text.match(BLANK) ?? [];
}

/** True when the text still has a [blank] in it. */
export function hasBlank(text: string): boolean {
  return findBlanks(text).length > 0;
}

/** Start and end (exclusive) of the first [blank] at or after `from`, brackets included, or null. */
export function firstBlankRange(text: string, from = 0): { start: number; end: number } | null {
  const re = new RegExp(BLANK.source, BLANK.flags);
  re.lastIndex = Math.max(0, from);
  const m = re.exec(text);
  return m ? { start: m.index, end: m.index + m[0].length } : null;
}

/**
 * Adds a starter to a field's text. Descriptions get it as a new "- " bullet line;
 * the summary gets it as the next sentence. Returns the new text and where the starter
 * begins in it, so the first blank after that point can be selected.
 */
export function insertPhrase(text: string, phrase: string, group: PhraseGroup): { text: string; from: number } {
  const before = text.replace(/\s+$/u, "");
  if (group === "summary") {
    const prefix = before ? `${before} ` : "";
    return { text: `${prefix}${phrase}`, from: prefix.length };
  }
  const prefix = before ? `${before}\n- ` : "- ";
  return { text: `${prefix}${phrase}`, from: prefix.length };
}
