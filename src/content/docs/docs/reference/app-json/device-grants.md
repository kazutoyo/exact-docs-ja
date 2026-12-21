---
title: "デバイスグラント（grant）"
description: "各デバイスグラント（grant）に対応する用途キー（purpose key）、iOS の使用目的説明文、Android の権限を参照します。"
---
この一覧は、各デバイスグラント（grant）と iOS の用途キーおよび Android のパーミッションを対応付けたものです。ホスト側のサポート状況は操作によって異なります。`@exact/media` などのパッケージについては、デバイス行が同じハードウェアを指している場合でも、その[モジュールケーパビリティ（capability）要件](/exact-docs-ja/docs/reference/app-json/module-capabilities/)に従ってください。

`<key>` が付いた行では、目的を翻訳できるようにベース文字列テーブルからキーを指定してください。

```ts
export const grants = 'device.geolocation-approximate locationPurpose';
```

`strings/en.json` には `{ "locationPurpose": "Shows the weather where you are." }` が格納されています。`device.push` のようにキーを取らない行ではキーを省略してください。

- `device.microphone <key>`: iOS `NSMicrophoneUsageDescription`、Android `RECORD_AUDIO`。
- `device.microphone-background <key>`: Android `FOREGROUND_SERVICE`、`FOREGROUND_SERVICE_MICROPHONE`。`device.microphone` が必要です。
- `device.calls <key>`: Android `MANAGE_OWN_CALLS`、`FOREGROUND_SERVICE`、`FOREGROUND_SERVICE_PHONE_CALL`、`FOREGROUND_SERVICE_MICROPHONE`、`USE_FULL_SCREEN_INTENT`。`device.microphone` が必要です。
- `device.camera <key>`: iOS `NSCameraUsageDescription`。
- `device.geolocation <key>`: iOS `NSLocationWhenInUseUsageDescription`、Android `ACCESS_FINE_LOCATION`、`ACCESS_COARSE_LOCATION`。
- `device.geolocation-approximate <key>`: iOS `NSLocationWhenInUseUsageDescription`、Android `ACCESS_COARSE_LOCATION`。`device.geolocation` の代わりに使用します。
- `device.geolocation-background <key>`: iOS `NSLocationAlwaysAndWhenInUseUsageDescription`、Android `ACCESS_BACKGROUND_LOCATION`、`RECEIVE_BOOT_COMPLETED`。`device.geolocation` が必要で、`device.geolocation-approximate` とは併用できません。
- `device.notifications <key>`: Android `POST_NOTIFICATIONS`、`RECEIVE_BOOT_COMPLETED`。
- `device.push`: `device.notifications` が必要です。
- `device.speech-recognition <key>`: iOS `NSSpeechRecognitionUsageDescription`。
- `device.photos-add <key>`: iOS `NSPhotoLibraryAddUsageDescription`。
- `device.photos <key>`: iOS `NSPhotoLibraryUsageDescription`、Android `READ_EXTERNAL_STORAGE maxSdkVersion=32`、`READ_MEDIA_IMAGES`、`READ_MEDIA_VISUAL_USER_SELECTED`、`ACCESS_MEDIA_LOCATION`。
- `device.health-read <key>`: iOS `NSHealthShareUsageDescription`。コンパニオンキーは `NSHealthUpdateUsageDescription`。
- `device.health-write <key>`: iOS `NSHealthUpdateUsageDescription`。コンパニオンキーは `NSHealthShareUsageDescription`。
- `device.contacts <key>`: iOS `NSContactsUsageDescription`、Android `READ_CONTACTS`。
- `device.calendar <key>`: iOS `NSCalendarsFullAccessUsageDescription`、Android `READ_CALENDAR`。書き込みには Android `WRITE_CALENDAR` も必要です。
- `device.calendar-write-only <key>`: iOS `NSCalendarsWriteOnlyAccessUsageDescription`、Android `READ_CALENDAR`、`WRITE_CALENDAR`。
- `device.local-network <key>`: iOS `NSLocalNetworkUsageDescription`。
- `device.local-auth <key>`: iOS `NSFaceIDUsageDescription`、Android `USE_BIOMETRIC`。
- `device.midi <key>`: 対応する iOS キーや Android パーミッションはありません。
- `device.motion <key>`: 対応する iOS キーや Android パーミッションはありません。
- `device.background-sync`: 対応する iOS キーや Android パーミッションはありません。
- `device.periodic-background-sync`: 対応する iOS キーや Android パーミッションはありません。
- `device.background-fetch`: 対応する iOS キーや Android パーミッションはありません。
- `device.login-item`: 対応する iOS キーや Android パーミッションはありません。
- `device.global-shortcuts`: 対応する iOS キーや Android パーミッションはありません。
- `device.attestation`: 対応する iOS キーや Android パーミッションはありません。
- `device.age-range`: 対応する iOS キーや Android パーミッションはありません。
- `device.shareplay`: 対応する iOS キーや Android パーミッションはありません。

- `device.tracking <key>`: iOS `NSUserTrackingUsageDescription`。
- `device.alarms <key>`: iOS `NSAlarmKitUsageDescription`、Android `SCHEDULE_EXACT_ALARM`、`POST_NOTIFICATIONS`、`RECEIVE_BOOT_COMPLETED`、`WAKE_LOCK`、`FOREGROUND_SERVICE`、`FOREGROUND_SERVICE_SYSTEM_EXEMPTED`。
- `device.nfc <key>`: iOS `NFCReaderUsageDescription`、Android `NFC`。
- `device.serial`: 対応する iOS キーや Android パーミッションはありません。
- `device.hid`: 対応する iOS キーや Android パーミッションはありません。
- `device.usb`: 対応する iOS キーや Android パーミッションはありません。

もう一方の HealthKit グラント（grant）がない場合、コンパニオンキーには同じ用途説明文が使用されます。イベントを書き込む Android のカレンダー操作には `WRITE_CALENDAR` も必要です。パッケージによっては追加のパーミッションが必要になる場合があります。たとえば、`@exact/media` の `takePhoto` には `android.permission.CAMERA` が必要です。

ある行が別の行を必要とする場合は、両方の行を含めてください。たとえば、`device.microphone-background` とともに `device.microphone` を宣言し、それぞれに用途キーを指定します。`device.geolocation-approximate` と `device.geolocation` はどちらか一方のみを選択してください。
