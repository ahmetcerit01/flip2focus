import type { Dictionary } from '../core';

/** Copy used when Blocked Apps is off (Release 1.0): never promises app blocking. */
export const noBlockingEn: Dictionary = {
  'end.message': 'Ending now stops your timer.',
  'paused.blockedStay': 'Your timer is paused until you put the phone back face down.',
  'help.step2.body': 'Place it on a flat surface and hold it still for about a second. Your session starts automatically.',
  'help.step3.body': 'If you lift the phone, you get a few seconds to put it back. Keep it up and the session pauses: the timer stops and the interruption is counted. Place the phone face down again and the same session continues. iOS can’t sense movement while the app is suspended, so Flip2Focus keeps the screen on during a session.',
  'help.step4.title': 'Automatic finish',
  'help.step4.body': 'When time is up, your session ends automatically and is saved to History.',
  'help.faq1.q': 'Why does Flip2Focus use motion sensors?',
  'help.faq1.a': 'Only to detect when the phone is lying face down so a session can start. Motion data never leaves your device.',
  'help.faq2.a': 'No — flip detection needs Flip2Focus open and Home on screen. Once a timed session has started it keeps running with the screen locked or in the background.',
  'about.body': 'Flip2Focus helps you disconnect from distractions by turning a simple physical gesture — flipping your phone face down — into a real focus session.',
  'about.privacy.body': 'Flip2Focus has no account and no backend. Your focus history stays on this device. Purchases are handled by Apple and RevenueCat.',
  'onb.magic.flipped': 'The timer runs.\nYou just focus.',
};

export const noBlockingTr: Dictionary = {
  'end.message': 'Şimdi bitirirsen zamanlayıcı durur.',
  'paused.blockedStay': 'Telefonu tekrar ekranı aşağı bakacak şekilde koyana kadar zamanlayıcı duraklatıldı.',
  'help.step2.body': 'Düz bir yüzeye koy ve yaklaşık bir saniye sabit tut. Seansın otomatik başlar.',
  'help.step3.body': 'Telefonu kaldırırsan geri koyman için birkaç saniyen olur. Havada tutarsan seans duraklar: zamanlayıcı durur ve kesinti sayılır. Telefonu tekrar ekranı aşağı bakacak şekilde koyduğunda aynı seans devam eder. iOS, uygulama askıdayken hareketi algılayamadığı için Flip2Focus seans boyunca ekranı açık tutar.',
  'help.step4.title': 'Otomatik bitiş',
  'help.step4.body': 'Süre dolunca seansın otomatik biter ve Geçmiş’e kaydedilir.',
  'help.faq1.q': 'Flip2Focus neden hareket sensörlerini kullanıyor?',
  'help.faq1.a': 'Yalnızca telefonun ekranı aşağı bakacak şekilde durduğunu algılayıp seansı başlatmak için. Hareket verisi cihazından çıkmaz.',
  'help.faq2.a': 'Hayır — çevirme algılaması için Flip2Focus açık ve Ana Sayfa ekranda olmalı. Süreli bir seans başladıktan sonra ekran kilitliyken ya da arka plandayken de sürer.',
  'about.body': 'Flip2Focus, telefonunu ekranı aşağı bakacak şekilde çevirmek gibi basit bir fiziksel hareketi gerçek bir odak seansına dönüştürerek dikkat dağıtıcılardan kopmana yardım eder.',
  'about.privacy.body': 'Flip2Focus’ta hesap ve sunucu yoktur. Odak geçmişin bu cihazda kalır. Satın alımlar Apple ve RevenueCat tarafından işlenir.',
  'onb.magic.flipped': 'Süre işler.\nSen sadece odaklan.',
};
