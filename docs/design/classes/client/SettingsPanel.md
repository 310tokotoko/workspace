# SettingsPanel 設計書

## 概要

`SettingsPanel` は保存先ディレクトリとスクレイピングモードを編集するモーダル UI です。

- 実装: `client/src/components/SettingsPanel.ts`
- 種別: 設定モーダル UI
- 主責務:
  - 現在設定の読込
  - モーダル開閉制御
  - 保存先変更
  - スクレイピングモード変更
  - 成功/失敗メッセージ表示

## コンポーネント図

```mermaid
flowchart LR
    User[User] --> SettingsPanel
    SettingsPanel --> ApiClient
    ApiClient --> ConfigAPI[/api/config]
```

## シーケンス図

```mermaid
sequenceDiagram
    participant User
    participant SP as SettingsPanel
    participant API as ApiClient
    participant Route as config route

    User->>SP: open()
    SP->>API: getConfig()
    API->>Route: GET /api/config
    Route-->>API: ConfigResponse
    API-->>SP: ConfigResponse
    SP->>SP: isOpen=true
    User->>SP: 保存
    SP->>SP: handleSave()
    opt outputDir changed
        SP->>API: setOutputDir(outputDir)
        API->>Route: PUT /api/config/output-dir
    end
    SP->>API: setScrapeMode(scrapeMode)
    API->>Route: PUT /api/config/scrape-mode
    Route-->>API: success
    API-->>SP: success
```

## アーキテクチャ

```mermaid
flowchart TB
    subgraph ModalState
        Open[isOpen]
        OutputDir[outputDir]
        Mode[scrapeMode]
        Error[errorMessage]
        Success[successMessage]
    end

    subgraph UI
        Overlay[overlay]
        Input[input]
        Radios[mode radios]
        Save[save button]
    end

    SettingsPanel --> Open
    SettingsPanel --> OutputDir
    SettingsPanel --> Mode
    SettingsPanel --> Error
    SettingsPanel --> Success
    Overlay --> SettingsPanel
    Input --> SettingsPanel
    Radios --> SettingsPanel
    Save --> SettingsPanel
    SettingsPanel --> ApiClient
```

## クラス図

```mermaid
classDiagram
    class SettingsPanel {
        -container
        -isOpen
        -outputDir
        -scrapeMode
        -errorMessage
        -successMessage
        +mount(container)
        +open()
        -close()
        -render()
        -setupEventListeners()
        -handleSave()
        -escapeHtml(str)
    }

    class ApiClient {
        +getConfig()
        +setOutputDir(outputDir)
        +setScrapeMode(mode)
    }

    SettingsPanel --> ApiClient
```

## 状態遷移図

```mermaid
stateDiagram-v2
    [*] --> Closed
    Closed --> LoadingConfig: open()
    LoadingConfig --> Open: load success
    LoadingConfig --> OpenWithError: load fail
    Open --> Saving: 保存
    OpenWithError --> Saving: 保存
    Saving --> OpenSuccess: save success
    Saving --> OpenWithError: save fail
    Open --> Closed: close
    OpenWithError --> Closed: close
    OpenSuccess --> Closed: close
```

## 補足

保存処理では `outputDir` が変更された場合のみ保存先更新 API を呼び出し、その後にスクレイピングモード保存を実施します。
