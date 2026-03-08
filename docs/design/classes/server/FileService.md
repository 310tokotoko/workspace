# FileService 設計書

## 概要

`FileService` はローカルファイルシステム操作を抽象化するサービスです。

- 実装: `server/src/services/FileService.ts`
- 種別: インフラサービス
- 主責務:
  - JSON 読み書き
  - HTML 保存
  - ディレクトリ作成
  - 存在確認と書込権限確認
  - バックアップ作成と復元

## コンポーネント図

```mermaid
flowchart LR
    ConfigManager --> FileService
    ScraperManager --> FileService
    FileService --> FileSystem[(filesystem)]
```

## シーケンス図

```mermaid
sequenceDiagram
    participant Caller as Service
    participant FSvc as FileService
    participant OS as File System

    Caller->>FSvc: writeJson(filePath, data)
    FSvc->>FSvc: ensureDir(dirname)
    FSvc->>OS: write temp file
    FSvc->>OS: rename temp file
    FSvc-->>Caller: complete
```

## アーキテクチャ

```mermaid
flowchart TB
    subgraph Services
        CFG[ConfigManager]
        SM[ScraperManager]
    end

    subgraph FileServiceLayer
        FSvc[FileService]
        JSON[readJson / writeJson]
        HTML[saveHtml]
        CHECK[exists / isWritable]
        BACKUP[createBackup / restoreFromBackup]
    end

    subgraph Storage
        Disk[(Local Disk)]
    end

    CFG --> FSvc
    SM --> FSvc
    FSvc --> JSON
    FSvc --> HTML
    FSvc --> CHECK
    FSvc --> BACKUP
    JSON --> Disk
    HTML --> Disk
    CHECK --> Disk
    BACKUP --> Disk
```

## クラス図

```mermaid
classDiagram
    class FileService {
        +readJson(filePath)
        +writeJson(filePath, data)
        +saveHtml(dir, filename, content)
        +listHtmlFiles(dir)
        +ensureDir(dir)
        +exists(filePath)
        +isWritable(dir)
        +createBackup(filePath)
        +restoreFromBackup(filePath)
        -isNodeError(err)
    }
```

## 状態遷移図

```mermaid
stateDiagram-v2
    [*] --> Idle
    Idle --> Reading: readJson/listHtmlFiles
    Idle --> Writing: writeJson/saveHtml
    Idle --> Checking: exists/isWritable
    Idle --> Backuping: backup/restore
    Reading --> Idle
    Writing --> Idle
    Checking --> Idle
    Backuping --> Idle
    Reading --> IOError: unexpected error
    Writing --> IOError: unexpected error
    IOError --> Idle: next operation
```

## 補足

JSON 保存は一時ファイル書込後に `rename` するため、単純上書きより安全性が高い構成です。
