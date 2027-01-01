---
title: "What Is a fun interface in Kotlin?"
description: "Kotlin fun interface explained simply: function type vs fun interface, what SAM conversion is, why your own interface needs fun, one Handler trap, and which one to pick."
pubDate: 2027-01-01
linkedinUrl: "https://www.linkedin.com/posts/mayankkumar-mk_androiddev-kotlin-androiddevelopment-share-7544782696712044545-T0V7/"
xUrl: "https://x.com/bymayankkumar/status/2139016176592396702"
tags: ["kotlin", "android", "lambdas", "basics"]
ogImage: "/og/kotlin-fun-interface.jpg"
ogImageAlt: "Title card: What is a fun interface in Kotlin? Tags: fun interface, Runnable { }, object :."
cover: "../../assets/blog/covers/kotlin-fun-interface.png"
coverAlt: "Title card: What is a fun interface in Kotlin? Tags: fun interface, Runnable { }, object :."
roadmap:
  topic: fun-interfaces
  code: true
---

> **In short:** A `fun interface` is an interface with only one function to fill in. The `fun` keyword lets callers pass a lambda (a block of code in `{ }`) instead of writing a whole class. Turning that lambda into an interface object is called SAM conversion.

Every Android developer writes this:

```kotlin
button.setOnClickListener { openDetails() }
```

`View.OnClickListener` is an interface, not a function. Yet a lambda works. Then you write your own listener interface the same way, and the lambda doesn't compile.

This post covers function type vs `fun interface`, SAM conversion, why your own interface needs `fun`, one Android trap, and which one to pick.

## What is a function type, and what is a fun interface?

Both describe "some code I can pass around and call later".

A **function type** describes only the shape of a function: what goes in and what comes out. `(Int) -> Unit` means "takes an `Int` and returns nothing" ([`Unit`](/blog/kotlin-any-unit-nothing/) means no useful value). We met function types in the [higher-order functions post](/blog/kotlin-higher-order-functions/).

A **fun interface** is a normal interface with exactly one function that has no body. It has its own name, and the `fun` keyword in front lets callers pass a lambda.

Say your app has an error screen with a Retry button. `ErrorView` is that custom view, and `retry()` is your own function that loads the screen again. Here is the same callback both ways:

```kotlin
// fun interface: a named interface with one function to fill in
fun interface OnRetryListener {
    fun onRetry(attempt: Int)
}

class ErrorView {
    // Function type: just the shape
    fun setOnRetry(onRetry: (Int) -> Unit) { /* ... */ }

    // fun interface
    fun setOnRetryListener(listener: OnRetryListener) { /* ... */ }
}

// The caller writes the same lambda for both
errorView.setOnRetry { attempt -> retry(attempt) }
errorView.setOnRetryListener { attempt -> retry(attempt) }
```

For the caller, they look the same. The difference is on the other side: one is only a shape, the other is a real interface with a name.

## What is SAM conversion?

SAM stands for Single Abstract Method. An abstract function is a function with no body, so whoever uses the interface must write it. A [SAM interface](https://kotlinlang.org/docs/fun-interfaces.html) has exactly one such function. `Runnable` (with `run()`) and `View.OnClickListener` (with `onClick()`) are SAM interfaces.

Without SAM conversion, you would write a one-off class with `object :`:

```kotlin
button.setOnClickListener(object : View.OnClickListener {
    override fun onClick(v: View) { openDetails() }
})
```

The interface has only one function to fill in, so Kotlin lets you pass just its body as a lambda and builds the object for you. That is SAM conversion. For [Java interfaces](https://kotlinlang.org/docs/java-interop.html#sam-conversions), it always works. It only works for interfaces, not for abstract classes.

## Why does my own interface need `fun`?

A normal Kotlin interface doesn't get SAM conversion:

```kotlin
interface OnRetryListener {
    fun onRetry(attempt: Int)
}

errorView.setOnRetryListener { attempt -> retry(attempt) }
// error: argument type mismatch: ... but 'OnRetryListener' was expected
```

Add `fun` in front of `interface`, as in the first section, and the same lambda works. Kotlin added this in [version 1.4](https://kotlinlang.org/docs/whatsnew14.html#sam-conversions-for-kotlin-interfaces). Java's `@FunctionalInterface` annotation doesn't do this job. Put it on a Kotlin interface, and you still get the same error.

The compiler checks a few rules for a `fun interface`:

- **Only one function without a body.** Kotlin has to know which function your lambda fills in. Add a second one, and the code doesn't compile:

```kotlin
fun interface OnRetryListener {
    fun onRetry(attempt: Int)
    fun onCancel()  // error: functional interface must have exactly one abstract function
}
```

- **Functions with a body are fine**, like `fun canRetry(attempt: Int) = attempt < 3`.
- **No property without a value**, like `val maxTries: Int`, and no generic function, like `fun <T> onRetry(value: T)`.

<picture>
  <source media="(max-width: 640px)" type="image/webp" srcset="/blog/kotlin-fun-interface/kotlin-fun-interface-mobile.webp" width="960" height="2225" />
  <source media="(max-width: 640px)" srcset="/blog/kotlin-fun-interface/kotlin-fun-interface-mobile.png" width="960" height="2225" />
  <source type="image/webp" srcset="/blog/kotlin-fun-interface/kotlin-fun-interface.webp" width="1600" height="779" />
  <img src="/blog/kotlin-fun-interface/kotlin-fun-interface.png" width="1600" height="779" loading="lazy" decoding="async" alt="Diagram: when does a lambda become an interface? A lambda passed to a Java interface like Runnable is converted with no keyword. A lambda passed to a Kotlin fun interface is converted, and an Int stays a plain int. A lambda passed to a normal Kotlin interface is a compile error, so you write object : or add fun. A function value passed twice becomes a new Runnable each time, so removeCallbacks finds nothing; create the Runnable once." />
</picture>

## Where can SAM conversion bite you?

Every time Kotlin converts a lambda, it creates a new object. That matters when you pass the same thing twice.

Say your news screen reloads every 30 seconds with a `Handler`, Android's class for running code later, and stops in `onStop()`:

```kotlin
// Almost right: refresh is a Kotlin function, not a Runnable
val refresh = { loadNews() }
handler.postDelayed(refresh, 30_000)
handler.removeCallbacks(refresh)   // in onStop(): removes nothing

// Right: make the Runnable once and reuse it
val refresh = Runnable { loadNews() }
handler.postDelayed(refresh, 30_000)
handler.removeCallbacks(refresh)   // in onStop(): removes it
```

In the first version, `refresh` has the function type `() -> Unit`. Each time you pass it where a `Runnable` is needed, Kotlin wraps it in a new `Runnable`. `postDelayed` gets one wrapper, and `removeCallbacks` gets another. [`removeCallbacks`](https://developer.android.com/reference/android/os/Handler#removeCallbacks(java.lang.Runnable)) looks for the exact object you posted, so it finds nothing. The reload still runs after the screen stops, with no warning. I checked this with Kotlin 2.5.0, and other developers [hit the same bug](https://discuss.kotlinlang.org/t/cannot-remove-callback-in-android-looper/14417).

In the second version, `Runnable { }` creates the object once. Both calls get the same object, so the remove works.

## Should you use a function type or a fun interface?

The [Kotlin docs](https://kotlinlang.org/docs/fun-interfaces.html#functional-interfaces-vs-type-aliases) give a simple rule. Use a function type when you only need the shape. It is shorter, and it is enough for most callbacks in Kotlin code.

Use a `fun interface` when you need more than the shape:

- A clear name, like `OnRetryListener`, in your code and in error messages.
- Extra functions with a body, like `canRetry()`.
- Java callers, who can then pass a plain lambda (see the FAQ).
- Code that runs very often. A function type wraps each `Int` in an `Integer` object (boxing). A `fun interface` keeps a plain `int`, which I checked with Kotlin 2.5.0.

| Feature | Function type `(Int) -> Unit` | `fun interface` | Normal `interface` |
| --- | --- | --- | --- |
| Caller can pass a lambda | Yes | Yes | No, needs `object :` |
| Can have extra functions with a body | No | Yes | Yes |
| Wraps each `Int` in an object | Yes | No | No |
| A Java caller writes | A lambda ending in `return Unit.INSTANCE;` | A plain lambda | A plain lambda |
| Good for | Simple callbacks in Kotlin | Named listeners, Java callers, code that runs very often | Interfaces with more than one function |

## Frequently asked questions

**Why can't I use `this` inside the lambda to mean the listener?**
Inside a lambda, `this` means the class around it, not the `Runnable`. For a task that posts itself again, like a clock that ticks every second, use `object :`:

```kotlin
val tick = object : Runnable {
    override fun run() {
        updateClock()
        handler.postDelayed(this, 1_000)  // this = the Runnable
    }
}
```

With `Runnable { }` here, `this` would be your Activity, and the code doesn't compile.

**Does each lambda become a hidden class in my app?**
Not anymore. Old Kotlin versions made a hidden class for each one. [Since Kotlin 1.5](https://kotlinlang.org/docs/whatsnew15.html#sam-adapters-via-invokedynamic), the JVM creates the object while the app runs, using `invokedynamic`. On Android, the build tool D8 turns it back into small classes.

**Can Java code pass a lambda to my Kotlin function?**
Yes, to any interface with one function to fill in. With a function type like `(String) -> Unit`, though, Java must end the lambda with `return Unit.INSTANCE;`. A `fun interface` avoids that.

## What should you remember?

A function type is only the shape of a function. A `fun interface` is a named interface with one function to fill in. Java interfaces get SAM conversion for free, and your own Kotlin interfaces need `fun`. Each conversion creates a new object, so when you need the same object twice, like with `removeCallbacks`, create it once. Use a function type for simple callbacks, and a `fun interface` when you need a name, extra functions, Java callers or no boxing.

If you want to test yourself, try the [fun interface interview questions](/interview/kotlin-fun-interface/). This post is the eighteenth topic in Stage 1 of my [Android roadmap](/roadmap/). The previous one is [reified](/blog/kotlin-reified/).

Which listener in your code could be a `fun interface`?
