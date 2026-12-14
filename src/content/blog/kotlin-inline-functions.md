---
title: "When Should You Use inline Functions in Kotlin?"
description: "Kotlin inline functions explained simply: what inline copies into your code, when it helps, when it hurts, and what noinline, crossinline and reified do."
pubDate: 2026-12-08
linkedinUrl: "https://www.linkedin.com/posts/mayankkumar-mk_androiddev-kotlin-androiddevelopment-share-7536102931989737472-GSAn/"
xUrl: "https://x.com/bymayankkumar/status/2130505218224009352"
tags: ["kotlin", "android", "lambdas", "basics"]
ogImage: "/og/kotlin-inline-functions.jpg"
ogImageAlt: "Title card: When should you use inline functions in Kotlin? Tags: inline, noinline, crossinline, reified."
cover: "../../assets/blog/covers/kotlin-inline-functions.png"
coverAlt: "Title card: When should you use inline functions in Kotlin? Tags: inline, noinline, crossinline, reified."
roadmap:
  topic: inline-and-reified
  code: true
---

> **In short:** Use `inline` on small functions that take a lambda. The compiler copies the function and the lambda into every place you call it, so no lambda object is created. Skip it for big functions and for functions with no lambda parameter.

You call inline functions every day. `map`, `filter`, `repeat` and `by viewModels()` are all inline. Writing your own is a different question, because `inline` can make your code faster or just bigger.

This post covers what `inline` does, when it helps, when it hurts, and what `noinline`, `crossinline` and `reified` are for.

## What does inline do?

In the [previous post](/blog/kotlin-higher-order-functions/), we saw that a lambda passed to a normal function becomes an object, and calling it goes through an `invoke` method.

`inline` asks the compiler to [copy the function body and the lambda into the caller](https://kotlinlang.org/docs/inline-functions.html). Your source code stays the same. Only the compiled code changes. There is no lambda object to create and no `invoke` call to make.

## When does inline help?

Say your app logs only in debug builds, and you have a small helper for it:

```kotlin
// Almost right: a new lambda object on every call, even when logging is off
fun logDebug(enabled: Boolean, message: () -> String) {
    if (enabled) println(message())
}

// Right: inline copies the check and the message into the caller
inline fun logDebug(enabled: Boolean, message: () -> String) {
    if (enabled) println(message())
}

fun saveUser(name: String, enabled: Boolean) {
    logDebug(enabled) { "Saving $name" }
}
```

`enabled` is true only in debug builds. The lambda `{ "Saving $name" }` uses `name`, a variable from `saveUser`. This is called capturing. A lambda that captures a variable is a new object on each call.

Here is `saveUser` in Java (Kotlin 2.4.21, shortened):

```java
// Without inline: a new Function0 that holds name, on every call
logDebug(enabled, () -> "Saving " + name);

// With inline: no object, no invoke call
if (enabled) {
    System.out.println("Saving " + name);
}
```

Without `inline`, `saveUser` creates the lambda object on every call, even when logging is off and the message is never used. With `inline`, there is no object at all. The check and the message sit right in `saveUser`.

<picture>
  <source media="(max-width: 640px)" type="image/webp" srcset="/blog/kotlin-inline-functions/kotlin-inline-functions-mobile.webp" width="960" height="2152" />
  <source media="(max-width: 640px)" srcset="/blog/kotlin-inline-functions/kotlin-inline-functions-mobile.png" width="960" height="2152" />
  <source type="image/webp" srcset="/blog/kotlin-inline-functions/kotlin-inline-functions.webp" width="1600" height="799" />
  <img src="/blog/kotlin-inline-functions/kotlin-inline-functions.png" width="1600" height="799" loading="lazy" decoding="async" alt="Diagram: what does inline copy into your code? Without inline, each call to logDebug creates a new lambda object that holds name, even when logging is off. With inline, the if check and the message are pasted into saveUser, so there is no object and no invoke call. noinline keeps one lambda as an object you can store or pass on. crossinline lets a lambda run inside another object, like a Runnable, but blocks return inside it." />
</picture>

## When should you not use inline?

- **Big functions.** The body is copied into every call site. A 40-line function called from 30 places adds 30 copies to your app.
- **Functions with no lambda parameter.** There is nothing to save. The compiler [warns you](https://kotlinlang.org/docs/inline-functions.html#noinline): "expected performance impact from inlining is insignificant."
- **Recursive functions.** A function can't copy itself into itself forever. In Kotlin 2.4.21 this is an error, not a warning: `inline function ... cannot be recursive`.
- **`open` functions.** A call to an `open` function is decided at runtime, so it can't be copied at compile time. The compiler stops you: "Only private or final members can be inlined."
- **Public functions that use private code.** A public inline function is copied into other modules, so it [can't use `private` or `internal` code](https://kotlinlang.org/docs/inline-functions.html#restrictions-for-public-api-inline-functions). To let it use internal code, mark that code `@PublishedApi`.

## What can a lambda do only in an inline function?

Because the lambda's code lands inside the caller, it can do two things a normal lambda can't.

**Return from the outer function.** This is called a non-local return:

```kotlin
fun firstNegative(prices: List<Int>): Int? {
    prices.forEach { if (it < 0) return it }  // leaves firstNegative
    return null
}
```

`it` is one price. `forEach` is inline, so `return` leaves `firstNegative`. With a normal function, the compiler says `'return' is prohibited here`.

**Call suspend functions.** Say `loadPage` is a `suspend` function that loads one page from the network:

```kotlin
suspend fun loadFirstPages() {
    repeat(3) { loadPage(it) }  // it = 0, 1, 2
}
```

This works even though `repeat` knows nothing about coroutines. The lambda isn't a suspend lambda. After inlining, `loadPage(it)` is just a line inside `loadFirstPages`, which is a `suspend` function. A normal function in place of `repeat` gives `suspension functions can only be called within coroutine body`.

## What do noinline and crossinline do?

`inline` applies to every lambda parameter by default. These two change that for one parameter.

**`noinline`** keeps one lambda as a normal object, so you can store it or pass it on. `by viewModels()` [marks its factory lambda `noinline`](https://github.com/androidx/androidx/blob/androidx-main/activity/activity/src/main/java/androidx/activity/ActivityViewModelLazy.kt) because it keeps it for later.

**`crossinline`** is for a lambda you call inside another object, like a `Runnable`:

```kotlin
inline fun runLater(crossinline action: () -> Unit): Runnable =
    Runnable { action() }
```

The `Runnable` may run long after the caller has finished, so a `return` inside `action` would have nothing to return from. `crossinline` tells the compiler to block `return` in that lambda. Without it, the compiler stops you and asks you to add it.

## What does reified do?

Generic types are [erased at runtime](https://kotlinlang.org/docs/generics.html#type-erasure). Inside `fun <T> isT(value: Any)`, the check `value is T` doesn't compile, because `T` is gone by then.

An inline function is copied into each caller, where the real type is known. So it can mark `T` as `reified` and use it:

```kotlin
inline fun <reified T> List<Any>.countOf(): Int = count { it is T }

val items: List<Any> = listOf("Email", 42, "Phone")
items.countOf<String>()  // 2, checked with: it instanceof String
```

On Android, you use this every day. `by viewModels<MainViewModel>()` and [`getSystemService<ConnectivityManager>()`](https://github.com/androidx/androidx/blob/androidx-main/core/core/src/main/java/androidx/core/content/Context.kt) are both `inline` with `reified`, so you don't have to pass `MainViewModel::class.java`. `reified` only works on inline functions.

| Feature | What it does | Use it when | Watch out |
| --- | --- | --- | --- |
| `inline` | Copies the function and its lambdas into the caller | Small helpers that take a lambda | Big functions make your app bigger |
| `noinline` | Keeps one lambda as a normal object | You store the lambda or pass it on | That lambda costs an object again |
| `crossinline` | Lets a lambda run inside another object | You call it from a `Runnable` or callback | No `return` inside that lambda |
| `reified` | Keeps the generic type at runtime | You need `is T` or `T::class` | Only on inline functions |

## Frequently asked questions

**Can a property be inline?**
Yes, if it has no backing field. A backing field is the hidden variable where a property stores its value ([backing field vs backing property](/blog/kotlin-backing-field-vs-backing-property/)). In `class Cart(val prices: List<Int>)`, you can write `inline val total: Int get() = prices.sum()`, because `total` is calculated each time and stores nothing. A property that stores a value can't be inline. The compiler says `inline property cannot have a backing field`.

**Is an inline function the same as an inline class?**
No. "Inline class" is the old name for a [value class](/blog/kotlin-value-class/), which wraps one value, usually without creating an extra object. An inline function copies code into the caller. They share a word, not a feature.

**Can Java code call an inline function?**
Yes, unless it has a `reified` type parameter. The compiler still creates a normal method, so Java can call it. Java just doesn't get the copy, so the lambda is an object again. Functions with `reified` are hidden from Java, because they only work when copied.

## What should you remember?

`inline` copies a function and its lambdas into the caller. Use it for small functions that take a lambda, or when you need `reified`. It also lets a lambda use `return` and call suspend functions. Use `noinline` to keep a lambda you store, and `crossinline` for a lambda you call inside another object. Skip `inline` for big functions and functions without lambdas.

If you want to test yourself, try the [inline function interview questions](/interview/kotlin-inline-functions/). This post is the sixteenth topic in Stage 1 of my [Android roadmap](/roadmap/). The previous one is [higher-order functions](/blog/kotlin-higher-order-functions/). Next: [What does reified do in Kotlin?](/blog/kotlin-reified/)

Which helper in your code takes a lambda, and is it `inline`?
