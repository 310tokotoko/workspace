# 設計書インデックス

このディレクトリには、実装コードを基準に整理した設計書を配置しています。

## 対象範囲

- アプリ単位の全体設計
- クラス単位の詳細設計
- フロントエンド / バックエンド / スクレイパーの責務分解
- 実装済みコードに対応する主要シーケンスと状態遷移

## 収録ドキュメント

### アプリ単位

- [system-design.md](./app/system-design.md)
  - コンポーネント図
  - シーケンス図
  - アーキテクチャ
  - クラス図
  - 状態遷移図

### クラス単位

- 全体索引
  - [classes/README.md](./classes/README.md)

- フロントエンド
  - [client/README.md](./classes/client/README.md)
  - [client-classes.md](./classes/client-classes.md) - 統合ビュー / 索引
    - `App`
    - `CompanyManager`
    - `ScrapeControl`
    - `ArticleList`
    - `SettingsPanel`
    - `ApiClient`
    - `ApiError`

- サーバーコア
  - [server/README.md](./classes/server/README.md)
  - [server-core-classes.md](./classes/server-core-classes.md) - 統合ビュー / 索引
    - `ConfigManager`
    - `ValidationError`
    - `FileService`
    - `ScraperManager`
    - `RateLimiter`

- スクレイパー
  - [scrapers/README.md](./classes/scrapers/README.md)
  - [scraper-classes.md](./classes/scraper-classes.md) - 統合ビュー / 索引
    - `BaseScraper`
    - `GoogleNewsScraper`
    - `YahooFinanceScraper`
    - `NikkeiScraper`
    - `YahooNewsScraper`

## 記述方針

- 実装ファイルを基準に責務を整理
- ルーターや型定義は、アプリ単位設計のコンポーネント/クラス図で補完
- クラス単位設計は、原則として「1クラス = 1設計書」で管理
- 統合ビューは一覧確認用であり、保守対象は個別ファイルを正とする
- クラス単位設計では、各クラスごとに以下を統一記載
  - 概要
  - コンポーネント図
  - シーケンス図
  - アーキテクチャ図
  - クラス図
  - 状態遷移図
