---
title: "What Is a Higher-Order Function in Kotlin?"
description: "Kotlin higher-order functions explained simply: function types, passing and returning functions, what a lambda becomes in bytecode, and what inline changes."
pubDate: 2026-12-05
linkedinUrl: "https://www.linkedin.com/posts/mayankkumar-mk_androiddev-kotlin-androiddevelopment-share-7535336855010127873-j85t/"
xUrl: "https://x.com/bymayankkumar/status/2129780439887843604"
tags: ["kotlin", "android", "lambdas", "basics"]
ogImage: "/og/kotlin-higher-order-functions.jpg"
ogImageAlt: "Title card: What is a higher-order function in Kotlin? Tags: (Int) -> Int, { it / 2 }, ::halfPrice, inline."
cover: "../../assets/blog/covers/kotlin-higher-order-functions.png"
coverAlt: "Title card: What is a higher-order function in Kotlin? Tags: (Int) -> Int, { it / 2 }, ::halfPrice, inline."
roadmap:
  topic: higher-order-functions
  code: true
---

> **In short:** A higher-order function is a function that takes another function as a parameter, returns one, or both. The lambda you pass is an object at runtime, and an `Int` that goes through it is boxed. Marking the higher-order function `inline` removes both.

You use higher-order functions every day: `map`, `filter`, `setOnClickListener { }`, `launch { }`. Fewer developers know what a lambda turns into after the compiler is done with it.

This post covers what a higher-order function is, how to pass and return functions, what a lambda becomes in bytecode, and what `inline` changes.

## What is a higher-order function?

A higher-order function [takes a function as a parameter, or returns a function](https://kotlinlang.org/docs/lambdas.html). To do that, Kotlin needs a type for "a function". This is a function type, written as `(input types) -> output type`.

Say your shop app shows prices, and the discount rule changes with each sale:

```kotlin
fun finalPrice(price: Int, discount: (Int) -> Int): Int {
    return discount(price)
}

finalPrice(80) { it - 10 }   // 70
finalPrice(80) { it / 2 }    // 40
```

`it` is the name Kotlin gives a lambda's only parameter. Here, `it` is the price. `discount` has the type `(Int) -> Int`: a function that takes an `Int` and returns an `Int`. `finalPrice` doesn't know which rule it will get. The caller decides. That is the main benefit. You write the fixed steps once and pass in the part that changes.

## How do you pass a function?

There are three common ways:

- **A lambda**, like `{ it - 10 }`. When the function is the last parameter, the lambda can go outside the parentheses. That is why `list.map { }` reads like part of the language.
- **A function reference**, like `::halfPrice`, which passes a function you already have.
- **A variable of a function type**, like `val rule: (Int) -> Int = { it / 2 }`.

```kotlin
fun halfPrice(price: Int) = price / 2

finalPrice(80, ::halfPrice)   // 40
```

## Can a function return a function?

Yes. Its return type is a function type:

```kotlin
fun discountFor(code: String): (Int) -> Int = when (code) {
    "HALF" -> { price -> price / 2 }
    else -> { price -> price }
}

val rule = discountFor("HALF")
rule(80)   // 40
```

The caller gets back a value it can call like any other function. This helps when the choice depends on data you only get at runtime, like a coupon code.

## What does a lambda become in bytecode?

The JVM has no function types. So Kotlin turns `(Int) -> Int` into an interface, `Function1<Integer, Integer>`, with one method: `invoke`. A function with no parameters uses `Function0`, with two uses `Function2`, and so on.

Here is `finalPrice` in Java (Kotlin 2.4.21), written out the way `javap` shows it:

```java
public static final int finalPrice(int price, Function1<? super Integer, Integer> discount) {
    return ((Number) discount.invoke(Integer.valueOf(price))).intValue();
}
```

`Function1` is generic, and generics only work with objects. So the `Int` is boxed into an `Integer` on the way in and unboxed on the way out. Some decompilers hide the `Integer.valueOf` call and show `discount.invoke(price)`, which looks free. It isn't. This is the same kind of boxing you saw with [value classes](/blog/kotlin-value-class/).

You may also read that every lambda becomes an anonymous class. That was true before Kotlin 2.0. [Since Kotlin 2.0](https://kotlinlang.org/docs/whatsnew20.html#generation-of-lambda-functions-using-invokedynamic), the compiler puts the lambda body in a private static method and uses `invokedynamic` to create the `Function1` object at runtime. Your build has no extra class file for it.

Whether you get a new object on each call depends on what the lambda uses:

- `{ it / 2 }` uses nothing from outside. The JVM creates one object and reuses it.
- `{ it - off }` uses `off`, a variable from the function that creates the lambda (like the sale amount in the next section). This is called capturing. Each call creates a new object that holds `off`.

<picture>
  <source media="(max-width: 640px)" type="image/webp" srcset="/blog/kotlin-higher-order-functions/kotlin-higher-order-functions-mobile.webp" width="960" height="2007" />
  <source media="(max-width: 640px)" srcset="/blog/kotlin-higher-order-functions/kotlin-higher-order-functions-mobile.png" width="960" height="2007" />
  <source type="image/webp" srcset="/blog/kotlin-higher-order-functions/kotlin-higher-order-functions.webp" width="1600" height="779" />
  <img src="/blog/kotlin-higher-order-functions/kotlin-higher-order-functions.png" width="1600" height="779" loading="lazy" decoding="async" alt="Diagram: what does your lambda become? A lambda that captures nothing becomes one shared Function1 object, and each Int is boxed. A lambda that captures a local variable becomes a new object on every call, and each Int is boxed. A lambda passed to an inline function becomes no object at all: its code is pasted into the caller and nothing is boxed." />
</picture>

## What does inline change?

`inline` tells the compiler to [copy the function and the lambda into the place where you call it](https://kotlinlang.org/docs/inline-functions.html). For a small helper that runs in a loop, that matters:

```kotlin
// Almost right: boxes every price, and a capturing lambda is a new object per call
fun applyToAll(prices: IntArray, rule: (Int) -> Int) {
    for (i in prices.indices) prices[i] = rule(prices[i])
}

// Right: inline pastes the loop and the lambda into the caller
inline fun applyToAll(prices: IntArray, rule: (Int) -> Int) {
    for (i in prices.indices) prices[i] = rule(prices[i])
}

// Say a sale takes the same amount off every price
fun startSale(prices: IntArray, off: Int) {
    applyToAll(prices) { it - off }   // it = one price, off = the sale amount
}
```

With `inline`, `startSale` in Java looks like this (shortened):

```java
public static final void startSale(int[] prices, int off) {
    for (int i = 0; i < prices.length; i++) {
        int it = prices[i];
        prices[i] = it - off;
    }
}
```

There is no `Function1`, no `invoke` call and no `Integer`. You may read that an inline call turns into just the math, like `10 * 2`. Not quite. The compiler first copies the argument into a local variable named `it`, then runs the lambda body on it. What goes away is the object, the `invoke` call and the boxing.

Keep `inline` for small functions that take a lambda. The body is copied into every call site, so a big inline function makes your app bigger. And you can't store an inline lambda in a property. The compiler stops you with `illegal usage of inline parameter` and asks you to mark it `noinline`.

| Feature | Lambda to a normal function | Lambda to an inline function | `::halfPrice` to a normal function |
| --- | --- | --- | --- |
| Object at runtime? | Yes. One shared object if it captures nothing, a new one per call if it does | No | Yes, one shared object |
| Extra class in your build? | No, since Kotlin 2.0 | No | Yes, a small class |
| `Int` boxed on each call? | Yes | No | Yes |
| Can you store it or return it? | Yes | No, unless the parameter is `noinline` | Yes |
| Good for | Callbacks you keep and call later | Small helpers called often, like `map` | Passing a function you already have |

## Frequently asked questions

**Is a lambda the same as a higher-order function?**
No. A lambda is a function value, like `{ it / 2 }`. A higher-order function is the function that takes or returns that value, like `finalPrice`.

**Does `list.map { it * 2 }` create a lambda object?**
No. `map` is `inline`, so the lambda becomes a plain loop in your code. But a `List<Int>` stores `Integer` objects, so each result is still boxed when it's added to the new list.

**Does any of this change on Android?**
Mostly no. One detail differs. [D8](https://developer.android.com/tools/d8) is the Android build tool that turns your compiled code into DEX, the format Android runs. Android has no `LambdaMetafactory`, so D8 turns `invokedynamic` lambdas back into small classes when it builds your app ([Jake Wharton explains how](https://jakewharton.com/androids-java-8-support/)). `inline` helps the same way on Android as on the JVM.

## What should you remember?

A higher-order function takes or returns a function. In bytecode, `(Int) -> Int` becomes `Function1`, and every `Int` that goes through it is boxed. A lambda that captures a variable is a new object on each call. `inline` removes the object and the boxing, so use it for small helpers that take a lambda.

If you want to test yourself, try the [higher-order function interview questions](/interview/kotlin-higher-order-functions/). This post is the fifteenth topic in Stage 1 of my [Android roadmap](/roadmap/). The previous one is [the init block](/blog/kotlin-init-block/). Next: [When should you use inline functions in Kotlin?](/blog/kotlin-inline-functions/)

Which helper in your code takes a lambda and runs inside a loop, and is it `inline`?
