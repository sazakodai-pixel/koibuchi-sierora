// サイトとニュース収集スクリプトで共有する型とカテゴリ定義。
// scripts/ から Node でそのまま実行できるよう、型の消去だけで動く書き方にしている（enum などは使わない）。

export type CategorySlug = "infra" | "app" | "ai" | "security" | "industry";

export type Category = {
  slug: CategorySlug;
  label: string;
  short: string;
  group: "インフラ系" | "アプリ系" | "業界";
  /** 自動分類に使うキーワード（小文字で比較） */
  keywords: string[];
};

export const CATEGORIES: Category[] = [
  {
    slug: "infra",
    label: "インフラ・クラウド",
    short: "インフラ",
    group: "インフラ系",
    keywords: [
      "aws", "azure", "google cloud", "gcp", "oci", "oracle cloud", "クラウド", "cloud", "データセンター", "data center",
      "サーバ", "server", "ネットワーク", "network", "5g", "仮想化", "vmware", "broadcom", "hyper-v", "kubernetes",
      "コンテナ", "ストレージ", "storage", "gpu", "nvidia", "半導体", "インフラ", "ec2", "s3", "graviton", "linux",
      "windows server", "メインフレーム", "ガバメントクラウド", "さくらのクラウド", "ipv6", "cdn", "障害",
    ],
  },
  {
    slug: "app",
    label: "アプリ・モダナイゼーション",
    short: "アプリ",
    group: "アプリ系",
    keywords: [
      "saas", "erp", "sap", "salesforce", "servicenow", "crm", "ローコード", "ノーコード", "low-code", "モダナイ",
      "レガシー", "マイグレーション", "刷新", "基幹", "業務システム", "microsoft 365", "office", "kintone", "workday",
      "アプリ", "開発", "devops", "api", "java", "python", ".net", "cobol", "システム開発", "プログラミング", "github",
      "テスト", "アーキテクト", "マイクロサービス", "windows 10", "windows 11", "サポート終了", "eol",
    ],
  },
  {
    slug: "ai",
    label: "生成AI・データ活用",
    short: "生成AI",
    group: "アプリ系",
    keywords: [
      "生成ai", "ai", "llm", "chatgpt", "openai", "claude", "anthropic", "gemini", "copilot", "rag", "エージェント",
      "agent", "機械学習", "データ活用", "データ基盤", "データ分析", "snowflake", "databricks", "bi", "ベクトル",
      "大規模言語モデル", "推論", "学習データ", "mcp",
    ],
  },
  {
    slug: "security",
    label: "セキュリティ・ガバナンス",
    short: "セキュリティ",
    group: "インフラ系",
    keywords: [
      "セキュリティ", "security", "脆弱性", "vulnerability", "ランサム", "ransomware", "不正アクセス", "情報漏え",
      "漏洩", "サイバー", "攻撃", "マルウェア", "フィッシング", "ゼロトラスト", "zero trust", "認証", "パスワード",
      "cve", "パッチ", "個人情報", "規制", "ガバナンス", "コンプライアンス", "法改正", "経済安全保障", "jpcert", "ipa",
      "インシデント", "侵害", "breach",
    ],
  },
  {
    slug: "industry",
    label: "SIer・IT業界動向",
    short: "業界動向",
    group: "業界",
    keywords: [
      "nttデータ", "ntt data", "富士通", "nec", "日立", "アクセンチュア", "ibm", "tis", "sci", "野村総合研究所", "nri",
      "伊藤忠テクノ", "ctc", "sier", "決算", "業績", "提携", "買収", "m&a", "dx", "it投資", "市場規模", "調査",
      "デジタル庁", "自治体", "官公庁", "受注", "人材", "it人材", "2025年の崖", "ベンダー", "gartner", "idc",
      "forrester",
    ],
  },
];

export const CATEGORY_BY_SLUG: Record<CategorySlug, Category> = Object.fromEntries(
  CATEGORIES.map((c) => [c.slug, c]),
) as Record<CategorySlug, Category>;

export function isCategorySlug(v: unknown): v is CategorySlug {
  return typeof v === "string" && CATEGORIES.some((c) => c.slug === v);
}

export type Article = {
  id: string;
  /** 新聞見出し風に整えたタイトル */
  title: string;
  /** 元記事のタイトル */
  originalTitle: string;
  category: CategorySlug;
  /** ISO 8601 */
  publishedAt: string;
  source: string;
  url: string;
  /** 3行要約 */
  summary: [string, string, string];
  /** SIer営業の着眼点 */
  salesAngle: string;
  /** 顧客にそのまま使える一言 */
  talkLine: string;
  /** 1〜5。大きいほど重要 */
  importance: number;
  /** "ai" = Claude が要約、"extract" = RSS本文からの簡易抽出 */
  summarizedBy: "ai" | "extract" | "editor";
};

export type NewsData = {
  /** 号の日付（日本時間, YYYY-MM-DD） */
  editionDate: string;
  /** 生成日時（ISO 8601） */
  generatedAt: string;
  sources: { name: string; ok: boolean }[];
  articles: Article[];
};
