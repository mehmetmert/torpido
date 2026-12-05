// Fihrist MVP kanun listesi (spec legal-index-tr §12). Kaynak: mevzuat.gov.tr (MevzuatTur=1 → Kanun).
// tertip: Düstur tertibi (5 = 1980 sonrası, 4 = 1960–1980, 3 = 1920–1960). Yanlışsa build.mjs 5/4/3/2/1 dener.
// abbr: arama/ışınlanma kısaltmaları ("tck 81"); küçük harf, Türkçe harf katlanmış (ı→i, ş→s…). İlki gösterilir.

export const AREAS = [
  { id: 'anayasa', en: 'Constitutional & administrative', tr: 'Anayasa ve idare' },
  { id: 'ceza', en: 'Criminal', tr: 'Ceza' },
  { id: 'medeni', en: 'Civil & obligations', tr: 'Medeni ve borçlar' },
  { id: 'usul', en: 'Procedure & enforcement', tr: 'Usul ve icra' },
  { id: 'ticaret', en: 'Commercial', tr: 'Ticaret' },
  { id: 'deniz', en: 'Maritime', tr: 'Deniz' },
  { id: 'is', en: 'Labour & social security', tr: 'İş ve sosyal güvenlik' },
  { id: 'vergi', en: 'Tax', tr: 'Vergi' },
  { id: 'yargi', en: 'Judiciary & profession', tr: 'Yargı teşkilatı ve meslek' },
  { id: 'diger', en: 'Other', tr: 'Diğer' },
];

/** @type {{no: string, tur?: number, tertip: number, abbr: string[], title: string, area: string, core?: boolean}[]} */
export const LAWS = [
  // Anayasa ve idare
  { no: '2709', tertip: 5, abbr: ['anayasa', 'ay'], title: 'Türkiye Cumhuriyeti Anayasası', area: 'anayasa', core: true },
  { no: '2577', tertip: 5, abbr: ['iyuk'], title: 'İdari Yargılama Usulü Kanunu', area: 'anayasa' },
  { no: '6216', tertip: 5, abbr: ['aymk'], title: 'Anayasa Mahkemesinin Kuruluşu ve Yargılama Usulleri Hakkında Kanun', area: 'anayasa' },
  { no: '657', tertip: 4, abbr: ['dmk'], title: 'Devlet Memurları Kanunu', area: 'anayasa' },
  { no: '4483', tertip: 5, abbr: ['mdkgyhk'], title: 'Memurlar ve Diğer Kamu Görevlilerinin Yargılanması Hakkında Kanun', area: 'anayasa' },
  { no: '2942', tertip: 5, abbr: ['kamulastirma'], title: 'Kamulaştırma Kanunu', area: 'anayasa' },
  { no: '4734', tertip: 5, abbr: ['kik'], title: 'Kamu İhale Kanunu', area: 'anayasa' },
  { no: '3194', tertip: 5, abbr: ['imar'], title: 'İmar Kanunu', area: 'anayasa' },
  { no: '5393', tertip: 5, abbr: ['belediye'], title: 'Belediye Kanunu', area: 'anayasa' },
  { no: '4982', tertip: 5, abbr: ['bedk'], title: 'Bilgi Edinme Hakkı Kanunu', area: 'anayasa' },
  { no: '6698', tertip: 5, abbr: ['kvkk'], title: 'Kişisel Verilerin Korunması Kanunu', area: 'anayasa' },

  // Ceza
  { no: '5237', tertip: 5, abbr: ['tck'], title: 'Türk Ceza Kanunu', area: 'ceza', core: true },
  { no: '5271', tertip: 5, abbr: ['cmk'], title: 'Ceza Muhakemesi Kanunu', area: 'ceza', core: true },
  { no: '5275', tertip: 5, abbr: ['infaz', 'cgtihk'], title: 'Ceza ve Güvenlik Tedbirlerinin İnfazı Hakkında Kanun', area: 'ceza' },
  { no: '5326', tertip: 5, abbr: ['kabahatler', 'kk'], title: 'Kabahatler Kanunu', area: 'ceza' },
  { no: '2559', tertip: 3, abbr: ['pvsk'], title: 'Polis Vazife ve Salâhiyet Kanunu', area: 'ceza' },
  { no: '6136', tertip: 3, abbr: ['ateslisilahlar'], title: 'Ateşli Silahlar ve Bıçaklar ile Diğer Aletler Hakkında Kanun', area: 'ceza' },
  { no: '5395', tertip: 5, abbr: ['ckk'], title: 'Çocuk Koruma Kanunu', area: 'ceza' },
  { no: '6284', tertip: 5, abbr: ['6284'], title: 'Ailenin Korunması ve Kadına Karşı Şiddetin Önlenmesine Dair Kanun', area: 'ceza' },
  { no: '3713', tertip: 5, abbr: ['temk', 'terorle'], title: 'Terörle Mücadele Kanunu', area: 'ceza' },
  { no: '5607', tertip: 5, abbr: ['kacakcilik'], title: 'Kaçakçılıkla Mücadele Kanunu', area: 'ceza' },
  { no: '2911', tertip: 5, abbr: ['tgyk'], title: 'Toplantı ve Gösteri Yürüyüşleri Kanunu', area: 'ceza' },

  // Medeni ve borçlar
  { no: '4721', tertip: 5, abbr: ['tmk', 'medeni'], title: 'Türk Medeni Kanunu', area: 'medeni', core: true },
  { no: '4722', tertip: 5, abbr: ['tmkyuk'], title: 'Türk Medeni Kanununun Yürürlüğü ve Uygulama Şekli Hakkında Kanun', area: 'medeni' },
  { no: '6098', tertip: 5, abbr: ['tbk', 'borclar'], title: 'Türk Borçlar Kanunu', area: 'medeni', core: true },
  { no: '634', tertip: 4, abbr: ['kmk'], title: 'Kat Mülkiyeti Kanunu', area: 'medeni' },
  { no: '2644', tertip: 3, abbr: ['tapu'], title: 'Tapu Kanunu', area: 'medeni' },
  { no: '3402', tertip: 5, abbr: ['kadastro'], title: 'Kadastro Kanunu', area: 'medeni' },
  { no: '6502', tertip: 5, abbr: ['tkhk'], title: 'Tüketicinin Korunması Hakkında Kanun', area: 'medeni' },
  { no: '5718', tertip: 5, abbr: ['mohuk'], title: 'Milletlerarası Özel Hukuk ve Usul Hukuku Hakkında Kanun', area: 'medeni' },
  { no: '5490', tertip: 5, abbr: ['nhk'], title: 'Nüfus Hizmetleri Kanunu', area: 'medeni' },

  // Usul ve icra
  { no: '6100', tertip: 5, abbr: ['hmk'], title: 'Hukuk Muhakemeleri Kanunu', area: 'usul', core: true },
  { no: '2004', tertip: 3, abbr: ['iik', 'icra'], title: 'İcra ve İflas Kanunu', area: 'usul' },
  { no: '6325', tertip: 5, abbr: ['huak', 'arabuluculuk'], title: 'Hukuk Uyuşmazlıklarında Arabuluculuk Kanunu', area: 'usul' },
  { no: '7201', tertip: 3, abbr: ['tebligat'], title: 'Tebligat Kanunu', area: 'usul' },
  { no: '492', tertip: 4, abbr: ['harclar'], title: 'Harçlar Kanunu', area: 'usul' },

  // Ticaret
  { no: '6102', tertip: 5, abbr: ['ttk'], title: 'Türk Ticaret Kanunu', area: 'ticaret' },
  { no: '6103', tertip: 5, abbr: ['ttkyuk'], title: 'Türk Ticaret Kanununun Yürürlüğü ve Uygulama Şekli Hakkında Kanun', area: 'ticaret' },
  { no: '5941', tertip: 5, abbr: ['cek'], title: 'Çek Kanunu', area: 'ticaret' },
  { no: '6362', tertip: 5, abbr: ['spk'], title: 'Sermaye Piyasası Kanunu', area: 'ticaret' },
  { no: '5411', tertip: 5, abbr: ['bankacilik'], title: 'Bankacılık Kanunu', area: 'ticaret' },
  { no: '5684', tertip: 5, abbr: ['sigortacilik'], title: 'Sigortacılık Kanunu', area: 'ticaret' },
  { no: '6769', tertip: 5, abbr: ['smk'], title: 'Sınai Mülkiyet Kanunu', area: 'ticaret' },
  { no: '5846', tertip: 3, abbr: ['fsek'], title: 'Fikir ve Sanat Eserleri Kanunu', area: 'ticaret' },
  { no: '4054', tertip: 5, abbr: ['rkhk', 'rekabet'], title: 'Rekabetin Korunması Hakkında Kanun', area: 'ticaret' },
  { no: '6563', tertip: 5, abbr: ['etk'], title: 'Elektronik Ticaretin Düzenlenmesi Hakkında Kanun', area: 'ticaret' },
  { no: '6361', tertip: 5, abbr: ['fkfffsk'], title: 'Finansal Kiralama, Faktoring, Finansman ve Tasarruf Finansman Şirketleri Kanunu', area: 'ticaret' },
  { no: '5464', tertip: 5, abbr: ['bkkk'], title: 'Banka Kartları ve Kredi Kartları Kanunu', area: 'ticaret' },

  // Deniz (TTK Beşinci Kitap ayrıca TTK içinde başlık olarak)
  { no: '815', tertip: 3, abbr: ['kabotaj'], title: 'Türkiye Sahillerinde Nakliyatı Bahriye (Kabotaj) ve Limanlarla Karasuları Dahilinde İcrayı San\'at ve Ticaret Hakkında Kanun', area: 'deniz' },
  { no: '618', tertip: 3, abbr: ['limanlar'], title: 'Limanlar Kanunu', area: 'deniz' },
  { no: '5312', tertip: 5, abbr: ['5312'], title: 'Deniz Çevresinin Petrol ve Diğer Zararlı Maddelerle Kirlenmesinde Acil Durumlarda Müdahale ve Zararların Tazmini Esaslarına İlişkin Kanun', area: 'deniz' },
  { no: '4490', tertip: 5, abbr: ['tugs'], title: 'Türk Uluslararası Gemi Sicili Kanunu', area: 'deniz' },
  { no: '854', tertip: 4, abbr: ['dik', 'denizis'], title: 'Deniz İş Kanunu', area: 'deniz' },

  // İş ve sosyal güvenlik
  { no: '4857', tertip: 5, abbr: ['ik', 'is'], title: 'İş Kanunu', area: 'is' },
  { no: '1475', tertip: 4, abbr: ['1475'], title: 'İş Kanunu (1475, yürürlükteki 14. madde)', area: 'is' },
  { no: '5510', tertip: 5, abbr: ['ssgss', '5510'], title: 'Sosyal Sigortalar ve Genel Sağlık Sigortası Kanunu', area: 'is' },
  { no: '6356', tertip: 5, abbr: ['stisk'], title: 'Sendikalar ve Toplu İş Sözleşmesi Kanunu', area: 'is' },
  { no: '7036', tertip: 5, abbr: ['imk'], title: 'İş Mahkemeleri Kanunu', area: 'is' },
  { no: '6331', tertip: 5, abbr: ['isgk'], title: 'İş Sağlığı ve Güvenliği Kanunu', area: 'is' },
  { no: '4447', tertip: 5, abbr: ['isk'], title: 'İşsizlik Sigortası Kanunu', area: 'is' },
  { no: '5953', tertip: 3, abbr: ['basinis'], title: 'Basın Mesleğinde Çalışanlarla Çalıştıranlar Arasındaki Münasebetlerin Tanzimi Hakkında Kanun', area: 'is' },

  // Vergi
  { no: '213', tertip: 4, abbr: ['vuk'], title: 'Vergi Usul Kanunu', area: 'vergi' },
  { no: '193', tertip: 4, abbr: ['gvk'], title: 'Gelir Vergisi Kanunu', area: 'vergi' },
  { no: '5520', tertip: 5, abbr: ['kvk'], title: 'Kurumlar Vergisi Kanunu', area: 'vergi' },
  { no: '3065', tertip: 5, abbr: ['kdvk'], title: 'Katma Değer Vergisi Kanunu', area: 'vergi' },
  { no: '6183', tertip: 3, abbr: ['aatuhk', 'amme'], title: 'Amme Alacaklarının Tahsil Usulü Hakkında Kanun', area: 'vergi' },
  { no: '488', tertip: 4, abbr: ['dvk', 'damga'], title: 'Damga Vergisi Kanunu', area: 'vergi' },
  { no: '197', tertip: 4, abbr: ['mtv'], title: 'Motorlu Taşıtlar Vergisi Kanunu', area: 'vergi' },
  { no: '1319', tertip: 4, abbr: ['emlak'], title: 'Emlak Vergisi Kanunu', area: 'vergi' },
  { no: '4760', tertip: 5, abbr: ['otv'], title: 'Özel Tüketim Vergisi Kanunu', area: 'vergi' },

  // Yargı teşkilatı ve meslek
  { no: '1136', tertip: 4, abbr: ['avukatlik', 'ak'], title: 'Avukatlık Kanunu', area: 'yargi' },
  { no: '1512', tertip: 4, abbr: ['noterlik'], title: 'Noterlik Kanunu', area: 'yargi' },
  { no: '2802', tertip: 5, abbr: ['hsk'], title: 'Hâkimler ve Savcılar Kanunu', area: 'yargi' },
  { no: '5235', tertip: 5, abbr: ['5235'], title: 'Adli Yargı İlk Derece Mahkemeleri ile Bölge Adliye Mahkemelerinin Kuruluş, Görev ve Yetkileri Hakkında Kanun', area: 'yargi' },
  { no: '2797', tertip: 5, abbr: ['yargitay'], title: 'Yargıtay Kanunu', area: 'yargi' },
  { no: '2575', tertip: 5, abbr: ['danistay'], title: 'Danıştay Kanunu', area: 'yargi' },
  { no: '4787', tertip: 5, abbr: ['aile'], title: 'Aile Mahkemelerinin Kuruluş, Görev ve Yargılama Usullerine Dair Kanun', area: 'yargi' },

  // Diğer
  { no: '2918', tertip: 5, abbr: ['ktk', 'trafik'], title: 'Karayolları Trafik Kanunu', area: 'diger' },
  { no: '5651', tertip: 5, abbr: ['5651'], title: 'İnternet Ortamında Yapılan Yayınların Düzenlenmesi ve Bu Yayınlar Yoluyla İşlenen Suçlarla Mücadele Edilmesi Hakkında Kanun', area: 'diger' },
];

/** "tck" → kanun kaydı (arama ve testler için). */
export function byAbbr(a) {
  const k = a.toLocaleLowerCase('tr');
  return LAWS.find((l) => l.no === k || l.abbr.includes(k)) ?? null;
}
