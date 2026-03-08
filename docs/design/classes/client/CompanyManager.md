# CompanyManager 設計書

## 概要

`CompanyManager` は企業一覧の表示、追加、編集、削除を担当する UI コンポーネントです。

- 実装: `client/src/components/CompanyManager.ts`
- 種別: 企業管理 UI
- 主責務:
  - 企業一覧表示
  - 入力バリデーション
  - 編集状態管理
  - API 呼び出し結果の反映

## コンポーネント図

```mermaid
flowchart LR
    User[User] --> CompanyManager
    CompanyManager --> ApiClient
    ApiClient --> CompaniesAPI[/api/companies]
```

## シーケンス図

```mermaid
sequenceDiagram
    participant User
    participant CM as CompanyManager
    participant API as ApiClient
    participant Route as companies route

    User->>CM: 企業名入力 + 登録
    CM->>CM: handleAdd()
    CM->>API: addCompany(name)
    API->>Route: POST /api/companies
    Route-->>API: Company
    API-->>CM: Company
    CM->>CM: refresh()
    CM->>API: getCompanies()
    API-->>CM: Company[]
    CM->>CM: render()
```

## アーキテクチャ

```mermaid
flowchart TB
    subgraph UIState
        Companies[companies]
        EditingId[editingId]
        Error[errorMessage]
    end

    subgraph UIElements
        Input[input]
        List[list]
        Buttons[add/edit/save/delete]
    end

    CompanyManager --> Companies
    CompanyManager --> EditingId
    CompanyManager --> Error
    Input --> CompanyManager
    List --> CompanyManager
    Buttons --> CompanyManager
    CompanyManager --> ApiClient
```

## クラス図

```mermaid
classDiagram
    class CompanyManager {
        -container
        -companies
        -editingId
        -errorMessage
        +mount(container)
        +refresh()
        -render()
        -renderCompanyItem(company, index)
        -setupEventListeners()
        -handleAdd()
        -handleSave(id)
        -handleDelete(id)
        -escapeHtml(str)
    }

    class ApiClient {
        +getCompanies()
        +addCompany(name)
        +updateCompany(id, name)
        +deleteCompany(id)
    }

    class Company

    CompanyManager --> ApiClient
    CompanyManager ..> Company
```

## 状態遷移図

```mermaid
stateDiagram-v2
    [*] --> Unmounted
    Unmounted --> Ready: mount()
    Ready --> Loading: refresh()
    Loading --> Ready: success
    Loading --> ErrorState: fail
    Ready --> Editing: 編集開始
    Editing --> Saving: 保存
    Saving --> Ready: save success
    Saving --> ErrorState: save fail
    Editing --> Ready: キャンセル
    Ready --> Deleting: 削除確認OK
    Deleting --> Ready: delete success
    Deleting --> ErrorState: delete fail
    ErrorState --> Ready: 次回成功
```

## 補足

編集中の行は `editingId` により一意に管理され、DOM 全体を再描画する単純な画面更新方式を採用しています。
