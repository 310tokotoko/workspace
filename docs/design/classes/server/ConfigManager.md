# ConfigManager 設計書

## 概要

`ConfigManager` は `config.json` を中心とした設定・企業一覧・記事メタデータの管理を担当します。

- 実装: `server/src/services/ConfigManager.ts`
- 種別: 永続化管理サービス
- 主責務:
  - 設定読込と初期化
  - 企業 CRUD
  - 保存先ディレクトリ検証
  - スクレイピングモード管理
  - 記事メタデータ管理
  - バックアップ復元

## コンポーネント図

```mermaid
flowchart LR
    Routes[API Routes] --> ConfigManager
    ConfigManager --> FileService
    FileService --> ConfigFile[(config.json)]
    FileService --> Backup[(config.json.bak)]
```

## シーケンス図

```mermaid
sequenceDiagram
    participant Route as API Route
    participant CFG as ConfigManager
    participant FS as FileService

    Route->>CFG: getConfig()
    CFG->>FS: readJson(config.json)
    alt 読込成功
        FS-->>CFG: AppConfig
        CFG-->>Route: merged config
    else 読込失敗
        CFG->>FS: restoreFromBackup(config.json)
        alt 復元成功
            FS-->>CFG: backup config
            CFG->>FS: writeJson(config.json, backup)
            CFG-->>Route: recovered config
        else 復元失敗
            CFG->>FS: writeJson(config.json, default)
            CFG-->>Route: default config
        end
    end
```

## アーキテクチャ

```mermaid
flowchart TB
    subgraph Callers
        CompaniesRoute[companies route]
        ConfigRoute[config route]
        ArticlesRoute[articles route]
        ScrapeRoute[scrape route]
    end

    subgraph Service
        CFG[ConfigManager]
        Validation[validation]
        Save[saveConfig]
    end

    subgraph IO
        FS[FileService]
        JSON[(config.json)]
        BAK[(config.json.bak)]
    end

    CompaniesRoute --> CFG
    ConfigRoute --> CFG
    ArticlesRoute --> CFG
    ScrapeRoute --> CFG
    CFG --> Validation
    CFG --> Save
    Save --> FS
    FS --> JSON
    FS --> BAK
```

## クラス図

```mermaid
classDiagram
    class ConfigManager {
        -fileService
        -configPath
        +constructor(configPath)
        +getConfig()
        +getCompanies()
        +addCompany(name)
        +updateCompany(id, name)
        +deleteCompany(id)
        +getOutputDir()
        +setOutputDir(dir)
        +getScrapeMode()
        +setScrapeMode(mode)
        +addArticles(articles)
        +getArticles(companyId)
        -saveConfig(config)
    }

    class FileService
    class ValidationError
    class Company
    class Article
    class AppConfig

    ConfigManager --> FileService
    ConfigManager ..> ValidationError
    ConfigManager ..> Company
    ConfigManager ..> Article
    ConfigManager ..> AppConfig
```

## 状態遷移図

```mermaid
stateDiagram-v2
    [*] --> Initializing
    Initializing --> ReadingConfig: getConfig()
    ReadingConfig --> Ready: success
    ReadingConfig --> RestoringBackup: read fail
    RestoringBackup --> Ready: restore success
    RestoringBackup --> CreatingDefault: restore fail
    CreatingDefault --> Ready: default save
    Ready --> Validating: add/update/delete/set
    Validating --> Saving: validation success
    Validating --> ValidationErrorState: validation fail
    Saving --> Ready: save success
    Saving --> IOError: save fail
    ValidationErrorState --> Ready: next request
    IOError --> Ready: next request
```

## 補足

`ConfigManager` はサーバー側の中心的な永続化窓口であり、他サービスが直接 `config.json` を扱わないように境界を作っています。
