# RateLimiter 設計書

## 概要

`RateLimiter` は同一サイトへの連続リクエスト間隔を保証するユーティリティクラスです。

- 実装: `server/src/utils/rateLimiter.ts`
- 種別: 制御ユーティリティ
- 主責務:
  - 最終実行時刻保持
  - 必要待機時間の算出
  - 次回要求の解放

## コンポーネント図

```mermaid
flowchart LR
    BaseScraper --> RateLimiter
    RateLimiter --> Clock[Date.now]
    RateLimiter --> Timer[setTimeout]
```

## シーケンス図

```mermaid
sequenceDiagram
    participant Scraper as BaseScraper
    participant RL as RateLimiter

    Scraper->>RL: wait()
    RL->>RL: remaining = interval - elapsed
    alt remaining > 0
        RL->>RL: setTimeout(remaining)
    end
    RL->>RL: lastRequestTime 更新
    RL-->>Scraper: continue
```

## アーキテクチャ

```mermaid
flowchart TB
    Scraper[BaseScraper / concrete scraper] --> RL[RateLimiter]
    RL --> Wait[wait()]
    RL --> State[lastRequestTime]
```

## クラス図

```mermaid
classDiagram
    class RateLimiter {
        -intervalMs
        -lastRequestTime
        +constructor(intervalMs)
        +wait()
        +getLastRequestTime()
    }
```

## 状態遷移図

```mermaid
stateDiagram-v2
    [*] --> Idle
    Idle --> Evaluating: wait()
    Evaluating --> Waiting: remaining > 0
    Evaluating --> Granted: remaining <= 0
    Waiting --> Granted: timeout elapsed
    Granted --> Idle: update lastRequestTime
```

## 補足

スクレイパーごとに別インスタンスを持つため、ソース間は並行でも同一ソース内では間隔制御が維持されます。
