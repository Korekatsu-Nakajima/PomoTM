export const LANGUAGE_STORAGE_KEY = "pomotm_lang";

export const SUPPORTED_LANGUAGES = ["ja", "en"] as const;

export type Language = (typeof SUPPORTED_LANGUAGES)[number];

export type LegalSection = {
  title: string;
  paragraphs: string[];
};

export type LegalDocument = {
  title: string;
  introduction: string;
  updatedAt: string;
  sections: LegalSection[];
};

export type TranslationDictionary = {
  timer: {
    Pomo: string;
    break: string;
    modeSwitchTitle: string;
    modeSwitchDescription: string;
    modeSwitchCancel: string;
    modeSwitchConfirm: string;
  };
  tabControl: {
    waiting: string;
    open: string;
    title: string;
    description: string;
    cancel: string;
    confirm: string;
    switching: string;
    unsupported: string;
    errors: {
      busy: string;
      saveFailed: string;
      timeout: string;
      unsafeState: string;
    };
  };
  altitudeRecovery: {
    title: string;
    description: string;
    detected: string;
    candidate: string;
    zeroCandidate: string;
    preservation: string;
    cancel: string;
    confirm: string;
    processing: string;
    error: string;
    reopen: string;
  };
  pwaInstall: {
    close: string;
    title: string;
    description: string;
    later: string;
    prompting: string;
    install: string;
  };
  reward: {
    title: string;
    description: string;
    videoLabel: string;
    waiting: string;
    watch: string;
    skip: string;
    itemGet: string;
    items: {
      doubleDrop: { name: string; description: string };
      balloonBoost: { name: string; description: string };
      goldBoost: { name: string; description: string };
    };
  };
  timerPresets: {
    title: string;
    description: string;
    open: string;
    close: string;
    classicName: string;
    classicDescription: string;
    deepPomoName: string;
    deepPomoDescription: string;
    longStudyName: string;
    longStudyDescription: string;
    PomoDuration: string;
    breakDuration: string;
    minutesShort: string;
    durationPattern: string;
    premiumOnly: string;
    selected: string;
    viewPremium: string;
    pauseToChange: string;
    PomoModeToChange: string;
    studyProgressNotice: string;
  };
  header: {
    privacyPolicy: string;
    Pomo25Minutes: string;
    break5Minutes: string;
    start: string;
    pause: string;
    reset: string;
    autoSwitch: string;
    premiumFeatureTitle: string;
    autoSwitchPremiumDescription: string;
    boostMode: string;
    boostModeDescription: string;
    close: string;
    debug: string;
    shop: string;
    openShop: string;
    settings: string;
    openSettings: string;
    goldTomatoes: string;
    nextCheckpoint: string;
    checkpointProgress: string;
    ufoDebugMode: string;
    catDebugMode: string;
    shortenToTenSeconds: string;
    setTenSeconds: string;
    on: string;
    off: string;
  };
  study: {
    openStudyHistory: string;
    totalPomoSessions: string;
    currentStreak: string;
    title: string;
    description: string;
    backToTimer: string;
    report: string;
    totalPomoTime: string;
    goldTomatoes: string;
    activeStudyDays: string;
    longestStreak: string;
    sessionsUnit: string;
    daysUnit: string;
    calendar: string;
    previousMonth: string;
    nextMonth: string;
    daily: string;
    weekly: string;
    monthly: string;
    PomoSessions: string;
    PomoTime: string;
    noActivity: string;
    guestNotice: string;
    loading: string;
    syncError: string;
    retry: string;
    premiumInsights: string;
    premiumInsightsDescription: string;
    premiumWeekly: string;
    premiumMonthly: string;
    premiumLockedTitle: string;
    premiumLockedDescription: string;
    premiumUpgrade: string;
    premiumChecking: string;
    premiumStatusError: string;
    PomoTrends: string;
    studyConsistency: string;
    streakProgress: string;
    dayStreakValue: string;
    periodComparison: string;
    averageDailyStudyTime: string;
    comparisonIncrease: string;
    comparisonDecrease: string;
    comparisonStable: string;
    comparisonNew: string;
    comparisonNone: string;
    dailyTrend: string;
    weeklyTrend: string;
    monthlyTrend: string;
    weekdayTendency: string;
    productivityPatterns: string;
    timeOfDayDistribution: string;
    mostProductiveTime: string;
    timeDataUnavailable: string;
    personalRecords: string;
    highestDailyPomo: string;
    mostProductiveWeek: string;
    bestStudyStreak: string;
    noPersonalRecords: string;
    personalizedInsights: string;
    mostActiveWeekday: string;
    frequencyIncrease: string;
    frequencyDecrease: string;
    frequencyStable: string;
    consistencyPositive: string;
    limitedHistory: string;
    notEnoughHistory: string;
    nextPeriodRecommendations: string;
    recommendationStart: string;
    recommendationAddDay: string;
    recommendationBalance: string;
    recommendationMaintain: string;
  };
  studyCard: {
    title: string;
    description: string;
    createButton: string;
    modalTitle: string;
    modalDescription: string;
    close: string;
    generating: string;
    generationError: string;
    previewAlt: string;
    formatLabel: string;
    square: string;
    portrait: string;
    story: string;
    customizeLabel: string;
    PomoTime: string;
    sessions: string;
    streak: string;
    gold: string;
    goldUnavailable: string;
    appUsageUnavailable: string;
    postTextLabel: string;
    resetText: string;
    shareLabel: string;
    downloadImage: string;
    copyImage: string;
    copyText: string;
    shareX: string;
    shareInstagram: string;
    shareLine: string;
    shareApps: string;
    nativeAppsHint: string;
    sharePrivacy: string;
    downloadSuccess: string;
    copyImageUnavailable: string;
    copyImageSuccess: string;
    copyImageFailed: string;
    copyTextSuccess: string;
    copyTextFailed: string;
    instagramFallback: string;
    nativeShareUnavailable: string;
    instagramShareHint: string;
    nativeShareSuccess: string;
    nativeTextOnly: string;
    shareFailed: string;
    xImageHint: string;
    lineImageHint: string;
    cardTitle: string;
    periodValue: string;
    generatedOn: string;
    weeklyProgress: string;
    noPomoActivity: string;
    footerTagline: string;
    currentStreak: string;
    PomoSessions: string;
    goldTomatoes: string;
    daysValue: string;
    shareIntro: string;
    shareThisWeek: string;
    sharePomoTime: string;
    shareSessions: string;
    shareStreak: string;
    shareGold: string;
    shareClosing: string;
  };
  settings: {
    title: string;
    description: string;
    language: string;
    japanese: string;
    english: string;
    sound: string;
    soundOn: string;
    soundOff: string;
    close: string;
    premiumCancelLink: string;
    premiumCancelScheduled: string;
    premiumCancelTitle: string;
    premiumCancelDescription: string;
    premiumCancelAvailableUntil: string;
    premiumCancelContinue: string;
    premiumCancelConfirmTitle: string;
    premiumCancelConfirmDescription: string;
    premiumCancelBack: string;
    premiumCancelConfirm: string;
    premiumCancelProcessing: string;
    premiumCancelSuccessTitle: string;
    premiumCancelSuccessDescription: string;
    premiumCancelClose: string;
    premiumCancelLoginRequired: string;
    premiumCancelNotActive: string;
    premiumCancelFailed: string;
  };
  legal: {
    termsLink: string;
    privacyLink: string;
    close: string;
    updatedLabel: string;
    navigationLabel: string;
    backToHome: string;
    externalPolicyTitle: string;
    googleAdsPolicyPrefix: string;
    googleAdsPolicyLink: string;
    googleAdsPolicySuffix: string;
    googleServicesPrefix: string;
    googleServicesLink: string;
    googleServicesMiddle: string;
    analyticsOptOutLink: string;
    googleServicesSuffix: string;
    disclaimerTitle: string;
    disclaimerParagraphs: string[];
    terms: LegalDocument;
    privacy: LegalDocument;
  };
  shop: {
    title: string;
    description: string;
    close: string;
    ufoUnlocked: string;
    unlockUfo: string;
    octopusUnlocked: string;
    unlockOctopus: string;
    doubleDrop: string;
    doubleDropDescription: string;
    balloonBoost: string;
    balloonBoostDescription: string;
    rocketBoost: string;
    rocketBoostDescription: string;
    goldBoost: string;
    goldBoostDescription: string;
    breakNote: string;
    activeRemaining: string;
    notOwned: string;
    use: string;
    premium: string;
    premiumPrice: string;
    premiumContinuousPlayback: string;
    premiumBoostMode: string;
    premiumAdvancedInsights: string;
    premiumTimerPresets: string;
    premiumBreakMode: string;
    premiumExclusive: string;
    premiumUpgrade: string;
    premiumComingSoon: string;
    premiumChecking: string;
    premiumActive: string;
    premiumActiveUntil: string;
    premiumLoginRequired: string;
    premiumCheckoutFailed: string;
    premiumCheckoutCanceled: string;
    premiumStatusFailed: string;
    premiumConfigurationMissing: string;
  };
};

export const translations: Record<Language, TranslationDictionary> = {
  ja: {
    timer: {
      Pomo: "集中",
      break: "休憩",
      modeSwitchTitle: "モードを切り替えますか？",
      modeSwitchDescription: "現在タイマーが動作しています。モードを切り替えると、現在のタイマーがリセットされます。続行しますか？",
      modeSwitchCancel: "キャンセル",
      modeSwitchConfirm: "モードを切り替える",
    },
    tabControl: {
      waiting: "別のタブがPomoTMを操作しています。",
      open: "このタブに切り替える",
      title: "このタブに操作を切り替えますか？",
      description: "別のタブが現在のタイマーを操作しています。切り替えると、そのタブでの操作は停止します。",
      cancel: "現在のタブを維持",
      confirm: "このタブに切り替える",
      switching: "安全に保存して操作を切り替えています…",
      unsupported: "このブラウザでは安全なタブ切り替えを利用できません。現在の操作タブを閉じてください。",
      errors: {
        busy: "別のタブ切り替えが進行中です。しばらくしてから再試行してください。",
        saveFailed: "ゲームデータを安全に保存できなかったため、切り替えを中止しました。",
        timeout: "現在の操作タブから応答がありませんでした。操作権限は変更されていません。",
        unsafeState: "現在のゲーム状態では安全に切り替えられません。進行中の画面を閉じてから再試行してください。",
      },
    },
    altitudeRecovery: {
      title: "標高データを復旧しますか？",
      description: "異常な標高データを検出したため、ゲームデータを保護して自動保存と同期を停止しました。",
      detected: "検出した標高",
      candidate: "復旧後の標高",
      zeroCandidate: "正常な同一Ownerの候補がないため、標高のみ0mに戻します。",
      preservation: "Gold Tomato、Tomato、Items、Buffs、Unlocksなど、標高以外のゲーム進行はそのまま維持されます。",
      cancel: "後で復旧する",
      confirm: "標高だけを復旧する",
      processing: "最新データを確認して復旧中…",
      error: "復旧できませんでした。元データは保持されています。別のタブを閉じてから、もう一度お試しください。",
      reopen: "標高データを復旧",
    },
    pwaInstall: {
      close: "インストール案内を閉じる",
      title: "アプリ化（ホーム画面に追加）しますか？",
      description: "PomoTMをホーム画面からすぐに開けるようになります。",
      later: "後で",
      prompting: "確認中…",
      install: "アプリをインストールする",
    },
    reward: {
      title: "お疲れ様でした！",
      description: "動画を見て、ボーナストマトモードを発動しますか？",
      videoLabel: "広告動画",
      waiting: "再生完了までお待ちください",
      watch: "動画を見てボーナス獲得",
      skip: "スキップして通常休憩",
      itemGet: "ITEM GET!",
      items: {
        doubleDrop: {
          name: "ダブルドロップ",
          description: "使用すると、30分間1回のトマト供給量が2倍になります。",
        },
        balloonBoost: {
          name: "気球・ロケットブースト",
          description: "使用すると、30分間気球・ロケットイベントの出現確率が2倍になります。",
        },
        goldBoost: {
          name: "ゴールドブースト",
          description: "使用すると、30分間金トマトの出現確率が2倍になります。",
        },
      },
    },
    timerPresets: {
      title: "タイマープリセット",
      description: "目的に合うPomoと休憩の組み合わせを選べます。",
      open: "タイマープリセットを開く",
      close: "タイマープリセットを閉じる",
      classicName: "クラシック・ポモドーロ",
      classicDescription: "いつもの25分Pomoと5分休憩です。",
      deepPomoName: "Deep Pomo",
      deepPomoDescription: "集中力を長く保ちたい学習セッション向けです。",
      longStudyName: "Long Pomo",
      longStudyDescription: "長時間の学習や負荷の高い課題に取り組むための設定です。",
      PomoDuration: "Pomo {minutes}分",
      breakDuration: "休憩 {minutes}分",
      minutesShort: "分",
      durationPattern: "Pomo {Pomo}分 / 休憩 {break}分",
      premiumOnly: "Premium限定",
      selected: "選択中",
      viewPremium: "Premiumの詳細を見る",
      pauseToChange: "実行中のタイマーを一時停止してからプリセットを変更してください。残り時間は自動では変更されません。",
      PomoModeToChange: "休憩を終了してPomoモードに戻ってからプリセットを変更してください。",
      studyProgressNotice: "現在のStudy Progressは25分Pomo完了だけを記録します。50分・90分Presetの完了を25分履歴として置き換えることはありません。",
    },
    header: {
      privacyPolicy: "プライバシーポリシー",
      Pomo25Minutes: "集中 25分",
      break5Minutes: "休憩 5分",
      start: "開始",
      pause: "一時停止",
      reset: "リセット",
      autoSwitch: "自動切り替え",
      premiumFeatureTitle: "プレミアム限定機能",
      autoSwitchPremiumDescription: "連続再生は、休憩終了後に次のPomoを自動で開始するPremium限定機能です。",
      boostMode: "ブーストモード",
      boostModeDescription: "ブーストモードは、Pomo中に1秒間隔のトマト供給を追加するPremium限定機能です。",
      close: "閉じる",
      debug: "デバッグ",
      shop: "アイテム管理",
      openShop: "アイテム管理を開く",
      settings: "設定",
      openSettings: "設定を開く",
      goldTomatoes: "所持している金のトマト",
      nextCheckpoint: "次のチェックポイント",
      checkpointProgress: "次のチェックポイントまでの進捗",
      ufoDebugMode: "UFOデバッグモード",
      catDebugMode: "猫デバッグモード",
      shortenToTenSeconds: "残り時間を10秒に短縮",
      setTenSeconds: "残り10秒にする",
      on: "ON",
      off: "OFF",
    },
    study: {
      openStudyHistory: "学習履歴を開く",
      totalPomoSessions: "ポモドーロ回数",
      currentStreak: "連続記録",
      title: "Pomo History",
      description: "Pomoの積み重ねをカレンダーとレポートで振り返れます。",
      backToTimer: "タイマーへ戻る",
      report: "Study Report",
      totalPomoTime: "ポモドーロ時間",
      goldTomatoes: "金トマト",
      activeStudyDays: "学習日数",
      longestStreak: "最長連続記録",
      sessionsUnit: "回",
      daysUnit: "日",
      calendar: "Study Calendar",
      previousMonth: "前月",
      nextMonth: "翌月",
      daily: "日",
      weekly: "週",
      monthly: "月",
      PomoSessions: "Pomo完了回数",
      PomoTime: "合計Pomo時間",
      noActivity: "この期間のPomo実績はありません。",
      guestNotice: "ゲスト履歴はこの端末に保存され、ログイン時にSession ID単位で統合されます。",
      loading: "学習履歴を読み込んでいます…",
      syncError: "学習履歴を同期できませんでした。端末上の未送信記録は保持されています。",
      retry: "再試行",
      premiumInsights: "Pomo insights",
      premiumInsightsDescription: "実際のPomo履歴から、推移・学習の傾向・継続状況・自己最高記録を確認できます。",
      premiumWeekly: "Weekly Report",
      premiumMonthly: "Monthly Report",
      premiumLockedTitle: "Pomo insights",
      premiumLockedDescription: "週・月ごとの推移、時間帯・曜日別の傾向、継続状況、自己最高記録をPremiumで確認できます。",
      premiumUpgrade: "Premiumにアップグレード",
      premiumChecking: "Premium状態を確認しています…",
      premiumStatusError: "Premium状態を確認できませんでした。時間をおいて再試行してください。",
      PomoTrends: "Pomo Trends",
      studyConsistency: "Study Consistency",
      streakProgress: "連続記録の推移",
      dayStreakValue: "{days}日連続",
      periodComparison: "Period Comparison",
      averageDailyStudyTime: "1日平均学習時間",
      comparisonIncrease: "前期間より{percent}%増加",
      comparisonDecrease: "前期間より{percent}%減少",
      comparisonStable: "前期間と同じ学習時間",
      comparisonNew: "前期間に記録がなく、今期間に学習を開始しました",
      comparisonNone: "比較できる学習記録がありません",
      dailyTrend: "日別学習時間",
      weeklyTrend: "週別学習時間",
      monthlyTrend: "月別学習時間",
      weekdayTendency: "曜日別の傾向",
      productivityPatterns: "Productivity Patterns",
      timeOfDayDistribution: "時間帯別の学習時間",
      mostProductiveTime: "最も学習している時間帯: {time}",
      timeDataUnavailable: "正確な完了時刻を取得できる履歴がないため、時間帯の傾向はまだ表示できません。",
      personalRecords: "Personal Records",
      highestDailyPomo: "1日の最高Pomo時間",
      mostProductiveWeek: "最も学習した週",
      bestStudyStreak: "自己最高連続記録",
      noPersonalRecords: "自己最高記録を算出できるPomo履歴がまだありません。",
      personalizedInsights: "Personalized Insights",
      mostActiveWeekday: "最も活発だった曜日の一つは{weekday}です。",
      frequencyIncrease: "学習日は前期間より{days}日増えました。",
      frequencyDecrease: "学習日は前期間より{days}日少なくなりました。",
      frequencyStable: "学習日数は前期間と同じです。",
      consistencyPositive: "今期間は{days}日間の連続記録を作れています。",
      limitedHistory: "傾向を詳しく判断するには、もう少し学習日の記録が必要です。",
      notEnoughHistory: "この期間には分析できるPomo履歴がまだありません。記録が増えると傾向を表示します。",
      nextPeriodRecommendations: "Next Period Recommendation",
      recommendationStart: "まずは都合のよい日に1回のPomoから始めてみましょう。",
      recommendationAddDay: "次の期間は、無理のない別の日にPomoを1回追加してみましょう。",
      recommendationBalance: "今の合計時間を保ちながら、学習日を少し分散すると続けやすくなります。",
      recommendationMaintain: "今のペースを維持し、続けやすかった曜日を次の期間にも活用しましょう。",
    },
    studyCard: {
      title: "My Study Card",
      description: "直近7日間のポモドーロを、勉強成果カードにして共有できます。",
      createButton: "My Study Cardを作る",
      modalTitle: "My Study Card",
      modalDescription: "表示する実績と画像サイズを選び、プレビューから共有できます。",
      close: "My Study Cardを閉じる",
      generating: "カード画像を生成しています…",
      generationError: "カード画像を生成できませんでした。もう一度お試しください。",
      previewAlt: "生成されたMy Study Cardのプレビュー",
      formatLabel: "画像サイズ",
      square: "Square",
      portrait: "Portrait",
      story: "Story",
      customizeLabel: "カードに表示する項目",
      PomoTime: "Pomo",
      sessions: "Pomo完了回数",
      streak: "現在の連続記録",
      gold: "金トマト所持数",
      goldUnavailable: "金トマト所持数を確認できないため、この項目は一時的に選択できません。",
      appUsageUnavailable: "PomoTMはアプリ利用時間を独立して計測していないため、推測値はカードに表示しません。ポモドーロ完了履歴に基づく正確な実績だけを使用します。",
      postTextLabel: "投稿文",
      resetText: "自動生成文に戻す",
      shareLabel: "画像・投稿文を共有",
      downloadImage: "画像を保存",
      copyImage: "画像をコピー",
      copyText: "投稿文をコピー",
      shareX: "で共有",
      shareInstagram: "Instagram",
      shareLine: "LINEで送る",
      shareApps: "その他のアプリで共有",
      nativeAppsHint: "対応端末では、共有シートに表示されるInstagram、Discord、FacebookなどのアプリへPNGを渡せます。利用可能なアプリは端末とブラウザによって異なります。",
      sharePrivacy: "学習データは、あなたが共有操作を行うまで外部へ送信されません。共有先での公開範囲は各サービスで確認してください。",
      downloadSuccess: "PNG画像を保存しました。",
      copyImageUnavailable: "このブラウザは画像コピーに対応していません。画像を保存してご利用ください。",
      copyImageSuccess: "PNG画像をクリップボードへコピーしました。",
      copyImageFailed: "画像をコピーできませんでした。画像の保存をお試しください。",
      copyTextSuccess: "投稿文をクリップボードへコピーしました。",
      copyTextFailed: "投稿文をコピーできませんでした。テキスト欄から手動でコピーしてください。",
      instagramFallback: "この環境ではInstagramへ画像を直接渡せないため、PNGを保存しました。Instagramアプリから手動で投稿してください。",
      nativeShareUnavailable: "このブラウザは共有シートに対応していません。画像保存・画像コピー・投稿文コピーをご利用ください。",
      instagramShareHint: "共有シートが開きました。利用可能な場合はInstagramを選択してください。",
      nativeShareSuccess: "共有シートへカードを渡しました。",
      nativeTextOnly: "この環境では画像を渡せないため、投稿文とURLだけを共有シートへ渡しました。",
      shareFailed: "共有を開始できませんでした。画像保存またはコピーをご利用ください。",
      xImageHint: "Xの投稿画面を開きました。Webから画像は自動添付されないため、保存またはコピーした画像を追加してください。",
      lineImageHint: "LINEの共有画面を開きました。LINEのWeb共有は画像を直接添付できないため、必要に応じて保存した画像を送信してください。",
      cardTitle: "My Study Report",
      periodValue: "{start} 〜 {end}",
      generatedOn: "作成日: {date}",
      weeklyProgress: "7日間のPomo Progress",
      noPomoActivity: "この7日間のPomo完了記録はまだありません",
      footerTagline: "集中して、育てて、また続けよう。",
      currentStreak: "現在の連続記録",
      PomoSessions: "Pomo完了回数",
      goldTomatoes: "金トマト所持数",
      daysValue: "{value}日",
      shareIntro: "PomoTMで今週も目標に向かって集中しました！",
      shareThisWeek: "直近7日間の記録:",
      sharePomoTime: "Pomo時間 {value}",
      shareSessions: "Pomo完了 {value}回",
      shareStreak: "現在 {value}日連続",
      shareGold: "金トマト {value}個",
      shareClosing: "集中を積み重ねて、少しずつ成長しよう。",
    },
    settings: {
      title: "設定",
      description: "表示言語はすぐに切り替わります。",
      language: "言語",
      japanese: "日本語",
      english: "English",
      sound: "音量",
      soundOn: "ON",
      soundOff: "OFF",
      close: "設定を閉じる",
      premiumCancelLink: "Premiumを解約",
      premiumCancelScheduled: "次回更新なし",
      premiumCancelTitle: "Premiumを解約",
      premiumCancelDescription: "解約しても、現在のお支払い期間が終了するまではPremium機能をご利用いただけます。",
      premiumCancelAvailableUntil: "解約後も{date}までPremium機能をご利用いただけます。",
      premiumCancelContinue: "解約内容を確認",
      premiumCancelConfirmTitle: "Premiumを解約しますか？",
      premiumCancelConfirmDescription: "現在の契約期間終了まではPremiumをご利用いただけます。次回の自動更新は行われません。",
      premiumCancelBack: "戻る",
      premiumCancelConfirm: "Premiumを解約する",
      premiumCancelProcessing: "解約処理中…",
      premiumCancelSuccessTitle: "Premiumの自動更新を停止しました。",
      premiumCancelSuccessDescription: "現在のPremium機能は{date}までご利用いただけます。",
      premiumCancelClose: "閉じる",
      premiumCancelLoginRequired: "Premiumを解約するにはログインが必要です。",
      premiumCancelNotActive: "有効なPremium契約を確認できませんでした。",
      premiumCancelFailed: "Premiumの解約処理を完了できませんでした。時間をおいてもう一度お試しください。",
    },
    legal: {
      termsLink: "利用規約",
      privacyLink: "プライバシーポリシー",
      close: "閉じる",
      updatedLabel: "最終更新",
      navigationLabel: "ページナビゲーション",
      backToHome: "トップページへ戻る",
      externalPolicyTitle: "外部ポリシー",
      googleAdsPolicyPrefix: "Googleによる広告関連データとCookieの取扱い、および広告のパーソナライズ設定については、",
      googleAdsPolicyLink: "Googleの広告ポリシー",
      googleAdsPolicySuffix: "をご確認ください。",
      googleServicesPrefix: "Google Analyticsを含むGoogleサービスへの情報送信とGoogleによる利用については、",
      googleServicesLink: "Googleサービスを使用するサイトやアプリから収集した情報の利用",
      googleServicesMiddle: "をご確認ください。Google Analyticsによる計測を制限する場合は、",
      analyticsOptOutLink: "Google Analyticsオプトアウトアドオン",
      googleServicesSuffix: "も利用できます。",
      disclaimerTitle: "免責事項",
      disclaimerParagraphs: [
        "当サイトでは、掲載する情報の正確性・安全性について十分に配慮していますが、その完全性や最新性を保証するものではありません。",
        "当サイトの情報を利用したこと、または当サイトから移動したリンク先で生じた損害・トラブルについて、当サイトは一切の責任を負いかねます。あらかじめご了承ください。",
      ],
      terms: {
        title: "利用規約",
        introduction: "本利用規約は、PomoTM（以下「本サービス」）の利用条件を定めるものです。本サービスを利用することで、本規約に同意したものとみなされます。",
        updatedAt: "2026年10月22日",
        sections: [
          {
            title: "1. サービスの目的",
            paragraphs: [
              "本サービスは、ポモドーロタイマー、物理演算を用いた視覚演出、アイテム等を通じて、勉強や作業の集中を補助する個人開発のWebアプリです。特定の成果、学習効果、生産性または継続的な提供を保証するものではありません。",
              "本サービスはゲストとして利用できます。アカウント機能は、本人確認、端末間同期、プレミアム状態または購入情報の管理等のために提供されます。",
            ],
          },
          {
            title: "2. アカウントの管理",
            paragraphs: [
              "利用者は、登録情報を正確に保ち、パスワード、Googleアカウントおよび認証端末を自己の責任で管理するものとします。第三者による不正利用が疑われる場合は、速やかに認証情報を変更してください。",
              "メールアドレス登録では、確認メールによる所有確認が完了するまでログイン機能を利用できません。虚偽の情報、他人の情報または権限のないアカウントを使用してはなりません。",
            ],
          },
          {
            title: "3. 禁止事項",
            paragraphs: [
              "法令または公序良俗に反する行為、不正アクセス、認証・課金処理の回避、他の利用者または第三者へのなりすまし、サービスの運営を妨害する過度な負荷、脆弱性の悪用、データの改ざん、マルウェアの送信を禁止します。",
              "本サービス、Google、Firebase、Cloudflareその他の第三者サービスの権利を侵害する行為、または各サービスの規約に違反する行為を禁止します。",
            ],
          },
          {
            title: "4. 知的財産権",
            paragraphs: [
              "本サービスに含まれるプログラム、デザイン、文章、画像、音声その他のコンテンツに関する権利は、運営者または正当な権利者に帰属します。法令で認められる範囲を超えた複製、再配布または商用利用はできません。",
            ],
          },
          {
            title: "5. サービスの変更・停止",
            paragraphs: [
              "保守、障害、セキュリティ対応、外部サービスの仕様変更その他の事情により、事前の通知なく本サービスの全部または一部を変更、中断または終了することがあります。",
            ],
          },
          {
            title: "6. 免責および責任の制限",
            paragraphs: [
              "本サービスは現状有姿で提供されます。利用可能性、正確性、完全性、特定目的への適合性、データの永続性について、法令上認められる範囲で保証しません。重要なデータは利用者自身で管理してください。",
              "本サービスの利用または利用不能、外部サービス、通信障害、データ消失等から生じた損害について、運営者は故意または重過失がある場合を除き、法令上認められる範囲で責任を負いません。消費者保護法令により制限できない権利は影響を受けません。",
            ],
          },
          {
            title: "7. 規約の変更",
            paragraphs: [
              "法令、機能または運用の変更に応じて本規約を改定することがあります。重要な変更は、本サービス内または公開ページ上で合理的な方法により案内します。改定後も利用を継続した場合、改定内容に同意したものとみなされます。",
            ],
          },
        ],
      },
      privacy: {
        title: "プライバシーポリシー",
        introduction: "本ポリシーは、PomoTMにおける利用者情報の取得、利用、保存および保護について説明するものです。",
        updatedAt: "2026年11月20日",
        sections: [
          {
            title: "1. 取得する情報",
            paragraphs: [
              "Firebase Authenticationを通じて、FirebaseのユーザーID、メールアドレス、メール確認状態、表示名、プロフィール画像、利用した認証方式をブラウザ上で取り扱います。Googleログインでは、Googleの同意画面で許可された基本プロフィール情報を受け取ります。現在の認証フローは、パスワードをPomoTMのAPIまたはCloudflare D1へ送信せず、アプリ独自のlocalStorageにも保存しません。",
              "端末のlocalStorageには、トマト数、Gold、アイテム、バフ、アンロック、最高標高、カメラ、言語、音声設定、PWA案内の非表示期限、ゲストのPomo完了履歴等を保存します。リポジトリ実装には、認証済みデータの端末キャッシュ、未送信Pomo履歴、および生のFirebase UIDではなくSHA-256化した所有者識別子も含まれます。アプリケーションコードはsessionStorage、IndexedDBまたは独自Cookieを直接使用しませんが、Firebase SDKはログイン状態を維持するため独自のブラウザ保存領域を使用します。",
              "認証済みPremium APIは、Firebase UID、表示名、メールアドレス、メール確認済みユーザーとして同期した日時と、Premium・Stripe Subscriptionの状態、期間、識別子およびWebhook処理記録をCloudflare D1で取り扱います。Stripe Checkoutを開始した場合、StripeへFirebase UIDを関連付けるmetadata、メールアドレス、表示名を送信します。決済カード番号等はStripeが直接処理し、PomoTMのクライアントまたはD1では保持しません。",
              "認証済みgame-data同期は2026年10月22日にProductionへ配備されました。ログイン後は、検証済みFirebase UIDごとのゲームsnapshot、schema version、revision、作成・更新日時をCloudflare D1のgame_progress tableで取り扱い、端末間同期と競合検出に利用します。",
              "Study Progressは、Pomo完了ごとのSession ID、UTC完了日時、25分のPomo時間、完了状態、およびアカウント固定のIANAタイムゾーンを取り扱います。認証済み履歴用のfocus_sessions table、users.study_time_zone migration、Study APIおよび画面はProduction適用・配備済みです。ログイン後のStudy同期は、検証済みFirebase UIDに所有権を固定してPomo完了履歴を端末間でappend-onlyに同期します。",
              "Cloudflare、Firebase Authentication、Firebase App Checkで設定されるreCAPTCHA Enterprise、Googleの広告script、Google Analytics 4等の外部サービスは、通信に伴うIPアドレス、ブラウザ・端末情報、アクセス日時、閲覧ページ、参照元、リクエスト情報等を各社のポリシーに従って取り扱うことがあります。",
            ],
          },
          {
            title: "2. 利用目的",
            paragraphs: [
              "取得した情報は、本人確認、ログイン状態とメール確認の管理、不正利用防止、端末上のゲーム進行・Study履歴・設定の保存、Pomo実績・Calendar・Streak・Reportの集計、Premium資格・Checkout・Subscriptionの管理、アクセス状況の分析とサービス改善、サービス提供、安全性の確保および法令上必要な対応のために利用します。",
              "現在のRepositoryには問い合わせフォームや問い合わせ送信APIはありません。認証済みgame-data同期はゲーム進行を保存・復元するために利用し、Study同期はログインした利用者自身のPomo完了履歴を端末間でappend-onlyに同期するために利用します。",
              "目的を変更する場合は、変更後の目的が合理的に関連する範囲で行い、必要に応じて本サービス内で案内または同意を取得します。",
            ],
          },
          {
            title: "3. 外部サービスと委託先",
            paragraphs: [
              "本サービスは、認証にGoogle Firebase Authentication、App Checkが設定されている場合の不正利用対策にGoogle reCAPTCHA Enterprise、静的配信・API・Premium・ゲームデータおよびStudy履歴保存にCloudflareおよびCloudflare D1、Checkout・決済・Subscription管理にStripeを利用します。各事業者は、それぞれのプライバシーポリシーおよび契約条件に基づいて情報を処理します。",
              "RepositoryはGoogle AdSenseの共通libraryをホーム画面だけで読み込みますが、広告unit、slotおよびadsbygoogle呼出しは未実装です。Privacy、Terms、404等の別ルートではlibraryを読み込まず、空の広告プレースホルダーも表示しません。同じホームURL上のモーダル表示後にAuto Adsを確実に停止できるとは限らず、AdSense管理画面のAuto Ads設定とProductionでの実広告配信は確認していません。Googleへの広告関連リクエストが行われる場合、Googleまたは第三者がCookie、web beacon、IPアドレスその他の識別子を各社のポリシーに従って利用することがあります。",
              "本サービスは、アクセス状況の把握とサービス改善のためGoogle Analytics 4を利用します。RepositoryのRoot Layoutは公開環境変数に正式なMeasurement IDが設定されたbuildで全ページ共通のGoogle tagを一度だけ読み込み、標準のページビュー、セッション、流入元、端末・ブラウザ情報およびIPアドレスから推定される地域等をGoogleへ送信します。Google AnalyticsはCookie等を使用することがあります。PomoTM独自のカスタムイベントは実装していません。Firebase Analyticsは初期化していません。",
            ],
          },
          {
            title: "4. 第三者提供",
            paragraphs: [
              "利用者情報を販売しません。利用者の同意がある場合、サービス提供に必要な委託先へ提供する場合、事業承継に伴う場合、または法令・裁判所・行政機関の適法な要請に対応する場合を除き、個人情報を第三者へ提供しません。",
            ],
          },
          {
            title: "5. データの管理と保存期間",
            paragraphs: [
              "合理的な技術的・組織的安全管理措置を講じますが、インターネット上の送信または保存の完全な安全性を保証するものではありません。認証情報はFirebase SDKにより管理し、本サービス独自のlocalStorageへパスワードやID tokenを保存しません。",
              "現在のRepositoryには、Firebaseアカウント、Cloudflare D1のユーザー・ゲーム進行・Study履歴・Subscription・Webhook記録、またはStripeの顧客・Subscriptionを自動削除する保存期間処理はありません。各外部サービス側の保存は各社のポリシーおよび契約条件に従います。端末内データはブラウザのサイトデータ削除により消去できます。",
            ],
          },
          {
            title: "6. 利用者の選択と削除",
            paragraphs: [
              "利用者はGoogleアカウント側で連携を解除でき、ブラウザのサイトデータ削除によりPomoTMのlocalStorageおよびCookieを消去できます。広告が配信される場合のパーソナライズ設定はGoogleの広告設定で変更でき、Google Analyticsによる計測はブラウザ設定またはGoogle Analyticsオプトアウトアドオンで制限できます。",
              "現在のRepositoryには、問い合わせフォーム、アカウント削除endpoint、またはFirebase・Cloudflare D1・Stripeの関連記録を一括削除する画面はありません。Premiumの解約操作は次回更新を停止する期末解約であり、アカウントや関連記録の削除ではありません。存在しない問い合わせ窓口や削除機能が利用できるとは案内しません。",
            ],
          },
          {
            title: "7. 未成年者",
            paragraphs: [
              "居住地域の法令上、個人情報の提供に保護者の同意が必要な年齢の利用者は、保護者の同意を得た上で本サービスを利用してください。",
            ],
          },
          {
            title: "8. ポリシーの変更",
            paragraphs: [
              "機能、外部サービスまたは法令の変更に応じて本ポリシーを改定することがあります。重要な変更は、本サービス内または公開ページ上で案内します。",
            ],
          },
        ],
      },
    },
    shop: {
      title: "アイテム管理",
      description: "獲得したアイテムの確認と使用ができます",
      close: "アイテム管理を閉じる",
      ufoUnlocked: "UFO解除済み",
      unlockUfo: "UFO解除",
      octopusUnlocked: "宇宙タコ解除済み",
      unlockOctopus: "宇宙タコ解除",
      doubleDrop: "ダブルドロップ",
      doubleDropDescription: "1回の供給量を増やすためのアイテムです。（有効時間: 30分）",
      balloonBoost: "気球ブースト",
      balloonBoostDescription: "気球イベントを強化するためのアイテムです。（有効時間: 30分）",
      rocketBoost: "ロケットブースト",
      rocketBoostDescription: "ロケットイベントを強化するためのアイテムです。（有効時間: 30分）",
      goldBoost: "ゴールドブースト",
      goldBoostDescription: "金トマトの出現確率をアップさせるアイテムです。（有効時間: 30分）",
      breakNote: "※一時停止・バックグラウンド中もアイテム時間は減算されます。通常の休憩中のみ停止し、広告ボーナス中は休憩中も減算されます。",
      activeRemaining: "使用中 残り{time}",
      notOwned: "未所持",
      use: "使用",
      premium: "プレミアム",
      premiumPrice: "月額 ¥240",
      premiumContinuousPlayback: "休憩終了後に次のPomoを自動開始する連続再生",
      premiumBoostMode: "Pomo中に1秒間隔で追加供給するブーストモード",
      premiumAdvancedInsights: "Pomo履歴を詳しく振り返るPomo insights",
      premiumTimerPresets: "50m/10m・90m/15mのユニークタイマー",
      premiumBreakMode: "広告動画なしでボーナスを自動取得",
      premiumExclusive: "プレミアム限定",
      premiumUpgrade: "プレミアムにアップグレード",
      premiumComingSoon: "決済機能は準備中です",
      premiumChecking: "プレミアムを確認しています…",
      premiumActive: "プレミアム利用中",
      premiumActiveUntil: "有効期限: {date}",
      premiumLoginRequired: "プレミアム機能を利用するにはログインが必要です。",
      premiumCheckoutFailed: "決済を開始できませんでした。時間をおいてもう一度お試しください。",
      premiumCheckoutCanceled: "決済がキャンセルされました。",
      premiumStatusFailed: "プレミアム状態を確認できませんでした。ゲームはそのまま利用できます。",
      premiumConfigurationMissing: "プレミアム決済は現在設定中です。",
    },
  },
  en: {
    timer: {
      Pomo: "Pomo",
      break: "Break",
      modeSwitchTitle: "Switch Mode?",
      modeSwitchDescription: "Your current timer is still running. Switching modes will reset your current timer. Do you want to continue?",
      modeSwitchCancel: "Cancel",
      modeSwitchConfirm: "Switch Mode",
    },
    tabControl: {
      waiting: "Another tab is controlling PomoTM.",
      open: "Switch to this tab",
      title: "Switch control to this tab?",
      description: "Another tab is currently controlling your timer. Switching control will stop interactions in that tab.",
      cancel: "Keep current tab",
      confirm: "Switch to this tab",
      switching: "Saving safely and switching control…",
      unsupported: "Safe tab switching is not available in this browser. Close the current controlling tab to continue here.",
      errors: {
        busy: "Another tab switch is already in progress. Try again in a moment.",
        saveFailed: "The switch was canceled because your game data could not be saved safely.",
        timeout: "The controlling tab did not respond. Control has not changed.",
        unsafeState: "PomoTM cannot switch tabs safely from the current game state. Close any in-progress screen and try again.",
      },
    },
    altitudeRecovery: {
      title: "Recover altitude data?",
      description: "PomoTM detected abnormal altitude data and paused automatic saving and syncing to protect your game data.",
      detected: "Detected altitude",
      candidate: "Altitude after recovery",
      zeroCandidate: "No safe same-owner recovery point is available, so only altitude will return to 0 m.",
      preservation: "Your Gold Tomatoes, tomatoes, items, buffs, unlocks, and all other game progress will stay unchanged.",
      cancel: "Recover later",
      confirm: "Recover altitude only",
      processing: "Checking the latest data and recovering…",
      error: "Recovery could not be completed. Your original data is still preserved. Close any other PomoTM tabs and try again.",
      reopen: "Recover altitude data",
    },
    pwaInstall: {
      close: "Close install prompt",
      title: "Add PomoTM to your home screen?",
      description: "Open PomoTM quickly from your home screen.",
      later: "Not now",
      prompting: "Opening…",
      install: "Install PomoTM",
    },
    reward: {
      title: "Nice work!",
      description: "Watch a short video to start Bonus Tomato Mode?",
      videoLabel: "REWARD VIDEO",
      waiting: "Please wait until the video finishes.",
      watch: "Watch video and unlock bonus",
      skip: "Skip and take a regular break",
      itemGet: "ITEM GET!",
      items: {
        doubleDrop: {
          name: "Double Drop",
          description: "Doubles the tomatoes delivered with each supply drop for 30 minutes.",
        },
        balloonBoost: {
          name: "Balloon & Rocket Boost",
          description: "Doubles the chance of balloon and rocket events for 30 minutes.",
        },
        goldBoost: {
          name: "Gold Boost",
          description: "Doubles the chance of Gold Tomatoes for 30 minutes.",
        },
      },
    },
    timerPresets: {
      title: "Timer Presets",
      description: "Choose a Pomo and break schedule that fits the work ahead.",
      open: "Open timer presets",
      close: "Close timer presets",
      classicName: "Classic Pomodoro",
      classicDescription: "The familiar 25-minute Pomo with a 5-minute break.",
      deepPomoName: "Deep Pomo",
      deepPomoDescription: "For longer study sessions that call for sustained concentration.",
      longStudyName: "Long Pomo",
      longStudyDescription: "Designed for extended study sessions and demanding assignments.",
      PomoDuration: "{minutes}-minute Pomo",
      breakDuration: "{minutes}-minute break",
      minutesShort: "m",
      durationPattern: "{Pomo} min Pomo / {break} min break",
      premiumOnly: "Premium only",
      selected: "Selected",
      viewPremium: "View Premium options",
      pauseToChange: "Pause the running timer before changing presets. Your remaining time will not change automatically.",
      PomoModeToChange: "Finish or reset the current break and return to Pomo mode before changing presets.",
      studyProgressNotice: "Study Progress currently records completed 25-minute Pomo sessions only. A 50- or 90-minute preset is never rewritten as a 25-minute history entry.",
    },
    header: {
      privacyPolicy: "Privacy Policy",
      Pomo25Minutes: "Pomo for 25 minutes",
      break5Minutes: "Break for 5 minutes",
      start: "Start",
      pause: "Pause",
      reset: "Reset",
      autoSwitch: "Auto Switch",
      premiumFeatureTitle: "Premium feature",
      autoSwitchPremiumDescription: "Continuous playback is a Premium feature that automatically starts the next Pomo after a break ends.",
      boostMode: "Boost Mode",
      boostModeDescription: "Boost Mode is a Premium feature. During Pomo sessions, it increases tomato supply to the same one-second interval as Debug Mode.",
      close: "Close",
      debug: "Debug",
      shop: "Item Shop",
      openShop: "Open Item Shop",
      settings: "Settings",
      openSettings: "Open Settings",
      goldTomatoes: "Gold Tomatoes owned",
      nextCheckpoint: "Next Checkpoint",
      checkpointProgress: "Progress to the next checkpoint",
      ufoDebugMode: "UFO Debug Mode",
      catDebugMode: "Cat Debug Mode",
      shortenToTenSeconds: "Set the remaining time to 10 seconds",
      setTenSeconds: "Set to 10 seconds",
      on: "ON",
      off: "OFF",
    },
    study: {
      openStudyHistory: "Open study history",
      totalPomoSessions: "Total Pomo",
      currentStreak: "Current streak",
      title: "Study History",
      description: "Review your completed Pomo sessions in a calendar and report.",
      backToTimer: "Back to timer",
      report: "Study Report",
      totalPomoTime: "Total Pomo Time",
      goldTomatoes: "Gold Tomatoes",
      activeStudyDays: "Active Study Days",
      longestStreak: "Longest Streak",
      sessionsUnit: "sessions",
      daysUnit: "days",
      calendar: "Study Calendar",
      previousMonth: "Previous month",
      nextMonth: "Next month",
      daily: "Daily",
      weekly: "Weekly",
      monthly: "Monthly",
      PomoSessions: "Pomo Sessions",
      PomoTime: "Pomo Time",
      noActivity: "No completed Pomo sessions in this period.",
      guestNotice: "Guest history stays on this device and is appended by Session ID when you sign in.",
      loading: "Loading study history…",
      syncError: "Study history could not be synchronized. Unsent device records are still preserved.",
      retry: "Retry",
      premiumInsights: "Pomo insights",
      premiumInsightsDescription: "Use your completed Pomo history to review trends, productivity patterns, consistency, and personal records.",
      premiumWeekly: "Weekly Report",
      premiumMonthly: "Monthly Report",
      premiumLockedTitle: "Pomo insights",
      premiumLockedDescription: "Premium adds weekly and monthly trends, time-of-day and weekday patterns, consistency, and personal records.",
      premiumUpgrade: "Upgrade to Premium",
      premiumChecking: "Checking Premium access…",
      premiumStatusError: "Premium access could not be verified. Please try again later.",
      PomoTrends: "Pomo Trends",
      studyConsistency: "Study Consistency",
      streakProgress: "Streak progress",
      dayStreakValue: "{days}-day streak",
      periodComparison: "Period Comparison",
      averageDailyStudyTime: "Average Daily Study Time",
      comparisonIncrease: "{percent}% more study time than the previous period",
      comparisonDecrease: "{percent}% less study time than the previous period",
      comparisonStable: "The same study time as the previous period",
      comparisonNew: "No study was recorded in the previous period; activity started in this period",
      comparisonNone: "There is no study activity available to compare",
      dailyTrend: "Daily study time",
      weeklyTrend: "Weekly study time",
      monthlyTrend: "Monthly study time",
      weekdayTendency: "Weekday tendency",
      productivityPatterns: "Productivity Patterns",
      timeOfDayDistribution: "Study time by time of day",
      mostProductiveTime: "Most productive time: {time}",
      timeDataUnavailable: "There are no records with verified completion times available for an accurate time-of-day pattern yet.",
      personalRecords: "Personal Records",
      highestDailyPomo: "Highest Daily Pomo Time",
      mostProductiveWeek: "Most Productive Week",
      bestStudyStreak: "Best Study Streak",
      noPersonalRecords: "There is not enough Pomo history to calculate personal records yet.",
      personalizedInsights: "Personalized Insights",
      mostActiveWeekday: "{weekday} was one of your most active study days.",
      frequencyIncrease: "You studied on {days} more days than in the previous period.",
      frequencyDecrease: "You studied on {days} fewer days than in the previous period.",
      frequencyStable: "Your number of active study days matched the previous period.",
      consistencyPositive: "You built a {days}-day streak during this period.",
      limitedHistory: "A few more active study days are needed before detailed trends can be identified.",
      notEnoughHistory: "There is not enough Pomo history in this period to analyze yet. Trends will appear as records grow.",
      nextPeriodRecommendations: "Next Period Recommendation",
      recommendationStart: "Start with one Pomo session on a day that feels manageable.",
      recommendationAddDay: "Try adding one Pomo session on one other manageable day next period.",
      recommendationBalance: "Keep a similar total while spreading sessions across another day to make the routine easier to sustain.",
      recommendationMaintain: "Keep your current pace and reuse the weekday that worked well for you next period.",
    },
    studyCard: {
      title: "My Study Card",
      description: "Turn your last seven days of Pomo progress into a shareable PomoTM card.",
      createButton: "Create My Study Card",
      modalTitle: "My Study Card",
      modalDescription: "Choose what to show and pick an image size, then share the exact preview you see.",
      close: "Close My Study Card",
      generating: "Creating your card image…",
      generationError: "We couldn't create the card image. Please try again.",
      previewAlt: "Preview of the generated My Study Card",
      formatLabel: "Image size",
      square: "Square",
      portrait: "Portrait",
      story: "Story",
      customizeLabel: "Show on my card",
      PomoTime: "Pomo Time",
      sessions: "Pomo Sessions",
      streak: "Current Streak",
      gold: "Gold Tomatoes",
      goldUnavailable: "Your Gold Tomato balance isn't available right now, so this item can't be selected.",
      appUsageUnavailable: "PomoTM does not track total app usage time separately, so the card does not show an estimate. It only uses verified completed Pomo history.",
      postTextLabel: "Post text",
      resetText: "Reset text",
      shareLabel: "Share your image and post",
      downloadImage: "Download image",
      copyImage: "Copy image",
      copyText: "Copy text",
      shareX: "Share on X",
      shareInstagram: "Instagram",
      shareLine: "Share to LINE",
      shareApps: "Share to other apps",
      nativeAppsHint: "On supported devices, the PNG can be sent to apps shown in your share sheet, such as Instagram, Discord, or Facebook. Available apps depend on your device and browser.",
      sharePrivacy: "Your study data stays on your device until you choose a share action. Review the audience settings in the app you share to.",
      downloadSuccess: "Your PNG image was downloaded.",
      copyImageUnavailable: "This browser can't copy images. Download the image instead.",
      copyImageSuccess: "The PNG image was copied to your clipboard.",
      copyImageFailed: "The image couldn't be copied. Try downloading it instead.",
      copyTextSuccess: "The post text was copied to your clipboard.",
      copyTextFailed: "The post text couldn't be copied. You can copy it manually from the text box.",
      instagramFallback: "This device can't send the image directly to Instagram, so the PNG was downloaded. Add it manually in the Instagram app.",
      nativeShareUnavailable: "This browser doesn't support the share sheet. Use Download Image, Copy Image, or Copy Text instead.",
      instagramShareHint: "The share sheet is open. Choose Instagram if it is available on your device.",
      nativeShareSuccess: "Your card was sent to the share sheet.",
      nativeTextOnly: "This device couldn't share the image file, so only the post text and URL were sent to the share sheet.",
      shareFailed: "Sharing couldn't start. Try downloading or copying the card instead.",
      xImageHint: "The X composer is open. Websites can't attach the image automatically, so add the downloaded or copied card before posting.",
      lineImageHint: "The LINE share page is open. LINE's web share cannot attach the image directly, so send the downloaded image separately if you want it included.",
      cardTitle: "My Study Report",
      periodValue: "{start} – {end}",
      generatedOn: "Created {date}",
      weeklyProgress: "7-Day Pomo Progress",
      noPomoActivity: "No completed Pomo sessions in the last seven days yet",
      footerTagline: "Pomo. Grow. Repeat.",
      currentStreak: "Current Streak",
      PomoSessions: "Pomo Sessions",
      goldTomatoes: "Gold Tomatoes",
      daysValue: "{value} days",
      shareIntro: "I've been making progress on my goals with PomoTM!",
      shareThisWeek: "My last 7 days:",
      sharePomoTime: "{value} Pomo Time",
      shareSessions: "{value} Pomo Sessions",
      shareStreak: "{value}-Day Study Streak",
      shareGold: "{value} Gold Tomatoes",
      shareClosing: "Keep studying, keep growing!",
    },
    settings: {
      title: "Settings",
      description: "Display language changes immediately.",
      language: "Language",
      japanese: "日本語",
      english: "English",
      sound: "Sound",
      soundOn: "ON",
      soundOff: "OFF",
      close: "Close Settings",
      premiumCancelLink: "Cancel Premium",
      premiumCancelScheduled: "No further renewals",
      premiumCancelTitle: "Cancel Premium",
      premiumCancelDescription: "You can continue using Premium until the end of your current billing period after cancellation.",
      premiumCancelAvailableUntil: "You can continue using Premium until {date} after cancellation.",
      premiumCancelContinue: "Review cancellation",
      premiumCancelConfirmTitle: "Cancel Premium?",
      premiumCancelConfirmDescription: "Premium remains available until the end of your current billing period. Your subscription will not renew automatically.",
      premiumCancelBack: "Back",
      premiumCancelConfirm: "Cancel Premium",
      premiumCancelProcessing: "Canceling…",
      premiumCancelSuccessTitle: "Premium auto-renewal has been stopped.",
      premiumCancelSuccessDescription: "You can continue using Premium until {date}.",
      premiumCancelClose: "Close",
      premiumCancelLoginRequired: "Sign in to cancel Premium.",
      premiumCancelNotActive: "An active Premium subscription could not be found.",
      premiumCancelFailed: "Premium could not be canceled. Please try again later.",
    },
    legal: {
      termsLink: "Terms of Service",
      privacyLink: "Privacy Policy",
      close: "Close",
      updatedLabel: "Last updated",
      navigationLabel: "Page navigation",
      backToHome: "Back to home",
      externalPolicyTitle: "External Policies",
      googleAdsPolicyPrefix: "For details about how Google handles advertising data and cookies, and how to manage ad personalization, see ",
      googleAdsPolicyLink: "Google's advertising policies",
      googleAdsPolicySuffix: ".",
      googleServicesPrefix: "To learn how Google uses information from sites or apps that use its services, see ",
      googleServicesLink: "How Google uses information from sites or apps that use our services",
      googleServicesMiddle: ". To limit Google Analytics measurement, you can also use the ",
      analyticsOptOutLink: "Google Analytics Opt-out Browser Add-on",
      googleServicesSuffix: ".",
      disclaimerTitle: "Disclaimer",
      disclaimerParagraphs: [
        "We take reasonable care to keep the information on this site accurate and safe, but we do not guarantee that it is complete or current.",
        "To the extent permitted by law, PomoTM is not responsible for loss or disputes arising from use of this site's information or from third-party sites reached through its links.",
      ],
      terms: {
        title: "Terms of Service",
        introduction: "These Terms of Service govern your use of PomoTM (the “Service”). By using the Service, you agree to these Terms.",
        updatedAt: "October 22, 2026",
        sections: [
          {
            title: "1. Purpose of the Service",
            paragraphs: [
              "The Service is an independently developed web application intended to support study and work sessions through a Pomodoro timer, physics-based visuals, and optional game items. It does not guarantee any particular result, learning outcome, productivity gain, or uninterrupted availability.",
              "The Service can be used as a guest. Account features may be provided for identity verification, cross-device synchronization, and management of premium or purchase status.",
            ],
          },
          {
            title: "2. Account Management",
            paragraphs: [
              "You are responsible for keeping your registration information accurate and for securing your password, Google account, and authenticated devices. If you suspect unauthorized use, promptly update the relevant credentials.",
              "Email accounts cannot use signed-in features until ownership is confirmed through the verification message. You must not use false information, another person’s information, or an account you are not authorized to use.",
            ],
          },
          {
            title: "3. Prohibited Conduct",
            paragraphs: [
              "You may not violate applicable law, gain unauthorized access, bypass authentication or payment controls, impersonate another person, place an unreasonable load on the Service, exploit vulnerabilities, alter data without authorization, transmit malware, or otherwise interfere with operation of the Service.",
              "You may not infringe the rights of the Service, Google, Firebase, Cloudflare, or any other third party, or use their services in violation of their applicable terms.",
            ],
          },
          {
            title: "4. Intellectual Property",
            paragraphs: [
              "Rights in the software, design, text, images, audio, and other content included in the Service belong to the operator or their respective lawful owners. You may not reproduce, redistribute, or commercially exploit that content beyond what applicable law permits.",
            ],
          },
          {
            title: "5. Changes and Suspension",
            paragraphs: [
              "The Service may be changed, suspended, or discontinued, in whole or in part and without prior notice, for maintenance, outages, security concerns, third-party service changes, or other operational reasons.",
            ],
          },
          {
            title: "6. Disclaimers and Limitation of Liability",
            paragraphs: [
              "The Service is provided “as is.” To the extent permitted by law, no warranty is made regarding availability, accuracy, completeness, fitness for a particular purpose, or permanent retention of data. You should maintain your own copy of important information.",
              "To the extent permitted by law, the operator is not liable for losses arising from use or inability to use the Service, third-party services, network failure, or loss of data, except where caused by willful misconduct or gross negligence. Rights that cannot be limited under applicable consumer law remain unaffected.",
            ],
          },
          {
            title: "7. Changes to These Terms",
            paragraphs: [
              "These Terms may be revised to reflect changes in law, features, or operation. Material changes will be communicated through the Service or a public page by reasonable means. Continued use after a revision constitutes acceptance of the updated Terms.",
            ],
          },
        ],
      },
      privacy: {
        title: "Privacy Policy",
        introduction: "This Policy explains how PomoTM collects, uses, stores, and protects information about its users.",
        updatedAt: "November 20, 2026",
        sections: [
          {
            title: "1. Information We Collect",
            paragraphs: [
              "Through Firebase Authentication, the browser handles a Firebase user ID, email address, email-verification status, display name, profile image, and authentication provider. If you choose Google sign-in, we receive the basic profile information approved on Google’s consent screen. The current authentication flow does not send passwords to the PomoTM API or Cloudflare D1 and does not store them in application-owned localStorage.",
              "Browser localStorage stores tomato counts, Gold, items, buffs, unlocks, maximum altitude, camera state, language, sound settings, the PWA prompt dismissal time, and guest Pomo-completion history. The repository implementation also includes an authenticated-data device cache, unsent Pomo history, and an owner identifier derived from the Firebase UID with SHA-256 rather than storing the raw UID in its key. Application code does not directly use sessionStorage, IndexedDB, or its own cookies, although the Firebase SDK uses its own browser storage to keep users signed in.",
              "The authenticated Premium API handles the Firebase UID, display name, email address, the time the verified user was synchronized, Premium and Stripe Subscription status, periods, identifiers, and webhook-processing records in Cloudflare D1. When Stripe Checkout is started, Stripe receives Firebase UID metadata, the email address, and the display name. Stripe directly processes payment-card details; PomoTM’s client and D1 do not store them.",
              "Authenticated game-data synchronization was deployed to Production on October 22, 2026. After sign-in, the Service handles a game snapshot, schema version, revision, and creation and update times for each verified Firebase UID in Cloudflare D1's game_progress table for cross-device synchronization and conflict detection.",
              "Study Progress handles a Session ID, UTC completion time, 25-minute Pomo duration, completion status, and an account-pinned IANA time zone for each completed Pomo. The focus_sessions table, users.study_time_zone migration, Study API, and UI have been applied and deployed to Production. After sign-in, Study synchronization binds ownership to the verified Firebase UID and appends completed Pomo history across devices.",
              "External services such as Cloudflare, Firebase Authentication, reCAPTCHA Enterprise when configured for Firebase App Check, Google’s advertising script, and Google Analytics 4 may handle IP addresses, browser or device information, access times, viewed pages, referrers, request details, and similar technical data under their own policies.",
            ],
          },
          {
            title: "2. How We Use Information",
            paragraphs: [
              "Information is used to authenticate users, maintain sign-in and email-verification state, prevent abuse, save game progress, Study history, and settings on the device, calculate Pomo totals, calendars, streaks, and reports, manage Premium eligibility, Checkout and Subscriptions, analyze access and improve the Service, operate and secure the Service, and satisfy legal obligations.",
              "The current repository has no contact form or inquiry-submission API. Authenticated game-data synchronization saves and restores game progress. Study synchronization appends the signed-in user's completed Pomo history across devices.",
              "If a purpose changes, the new purpose will remain reasonably related to the original purpose, and notice or consent will be provided when required.",
            ],
          },
          {
            title: "3. Service Providers",
            paragraphs: [
              "The Service uses Google Firebase Authentication for identity, Google reCAPTCHA Enterprise for abuse protection when Firebase App Check is configured, Cloudflare and Cloudflare D1 for static delivery, APIs, Premium data, game data, and Study history, and Stripe for Checkout, payment, and Subscription management. Each provider processes information under its own privacy policy and contractual terms.",
              "The repository loads the common Google AdSense library only on the home screen, but no ad unit, slot, or adsbygoogle call is implemented. Other routes such as Privacy, Terms, and 404 do not load the library or display an empty ad placeholder. Auto Ads cannot necessarily be stopped after a modal opens on the same home URL, and neither the Auto Ads settings in the AdSense console nor actual ad delivery in Production has been verified. When an advertising request is made to Google, Google or third parties may use cookies, web beacons, IP addresses, or other identifiers under their policies.",
              "The Service uses Google Analytics 4 to understand access and improve the Service. In builds where the official Measurement ID is set in the public environment variable, the repository’s Root Layout loads the shared Google tag once for all pages and sends standard page views, sessions, traffic sources, device and browser information, and approximate region inferred from the IP address to Google. Google Analytics may use cookies and similar technologies. No PomoTM-specific custom events are implemented. Firebase Analytics is not initialized.",
            ],
          },
          {
            title: "4. Disclosure to Third Parties",
            paragraphs: [
              "We do not sell personal information. Information is disclosed only with your consent, to service providers necessary to operate the Service, in connection with a business transfer, or when required by applicable law or a lawful request from a court or public authority.",
            ],
          },
          {
            title: "5. Security and Retention",
            paragraphs: [
              "Reasonable technical and organizational safeguards are used, but no internet transmission or storage system can be guaranteed completely secure. Authentication is managed through the Firebase SDK, and the Service does not store passwords or ID tokens in its own localStorage.",
              "The current repository implements no automatic retention-period deletion for Firebase accounts, Cloudflare D1 user, game-progress, Study-history, Subscription, or webhook records, or Stripe Customer and Subscription records. Retention by each external provider is governed by that provider’s policies and contractual terms. Local device data can be removed by clearing the site’s browser data.",
            ],
          },
          {
            title: "6. Your Choices and Deletion",
            paragraphs: [
              "You can revoke access in your Google Account and clear PomoTM localStorage and cookies by deleting the site’s browser data. If ads are delivered, personalization choices can be changed in Google’s ad settings. Google Analytics measurement can be limited through browser settings or the Google Analytics opt-out browser add-on.",
              "The current repository has no contact form, account-deletion endpoint, or screen that deletes related Firebase, Cloudflare D1, and Stripe records together. Canceling Premium schedules the Subscription not to renew at the end of the billing period; it does not delete the account or related records. This Policy does not claim that an unimplemented contact channel or deletion feature is available.",
            ],
          },
          {
            title: "7. Children",
            paragraphs: [
              "If the law where you live requires parental consent before providing personal information, you must obtain that consent before using the Service.",
            ],
          },
          {
            title: "8. Changes to This Policy",
            paragraphs: [
              "This Policy may be updated to reflect changes to features, service providers, or law. Material changes will be communicated through the Service or a public page.",
            ],
          },
        ],
      },
    },
    shop: {
      title: "Item Shop",
      description: "Manage and use your collected power-ups.",
      close: "Close Item Shop",
      ufoUnlocked: "UFO Unlocked",
      unlockUfo: "Unlock UFO",
      octopusUnlocked: "Space Octopus Unlocked",
      unlockOctopus: "Unlock Space Octopus",
      doubleDrop: "Double Drop",
      doubleDropDescription: "Increases each tomato delivery. (Duration: 30 min)",
      balloonBoost: "Balloon Boost",
      balloonBoostDescription: "Boosts balloon event odds. (Duration: 30 min)",
      rocketBoost: "Rocket Boost",
      rocketBoostDescription: "Boosts rocket event odds. (Duration: 30 min)",
      goldBoost: "Gold Boost",
      goldBoostDescription: "Increases the chance of Gold Tomatoes. (Duration: 30 min)",
      breakNote: "Item time continues during pauses and in the background. It pauses only during normal breaks and continues during ad bonus breaks.",
      activeRemaining: "Active, {time} remaining",
      notOwned: "Not owned",
      use: "Use",
      premium: "Premium",
      premiumPrice: "¥240 / month",
      premiumContinuousPlayback: "Continuous playback that starts the next Pomo after each break",
      premiumBoostMode: "Boost Mode with the same one-second extra supply interval as Debug Mode",
      premiumAdvancedInsights: "Pomo insights based on your completed Pomo history",
      premiumTimerPresets: "Premium 50m/10m and 90m/15m timer presets",
      premiumBreakMode: "Automatic bonus breaks without the reward video step",
      premiumExclusive: "Premium only",
      premiumUpgrade: "Upgrade to Premium",
      premiumComingSoon: "Payments coming soon",
      premiumChecking: "Checking Premium status…",
      premiumActive: "Premium active",
      premiumActiveUntil: "Active until {date}",
      premiumLoginRequired: "Sign in to use Premium features.",
      premiumCheckoutFailed: "Could not start checkout. Please try again later.",
      premiumCheckoutCanceled: "Checkout was canceled.",
      premiumStatusFailed: "Could not check Premium status. The game remains available.",
      premiumConfigurationMissing: "Premium checkout is currently being configured.",
    },
  },
};

export function isLanguage(value: unknown): value is Language {
  return typeof value === "string"
    && (SUPPORTED_LANGUAGES as readonly string[]).includes(value);
}
