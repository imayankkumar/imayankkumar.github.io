---
title: "What Does reified Do in Kotlin?"
description: "Kotlin reified explained simply: why generic types are erased, what reified writes into your compiled code, where the type still gets lost, and its limits."
pubDate: 2026-12-14
tags: ["kotlin", "android", "generics", "basics"]
ogImage: "/og/kotlin-reified.jpg"
ogImageAlt: "Title card: What does reified do in Kotlin? Tags: <T>, reified, is T, typeOf."
cover: "../../assets/blog/covers/kotlin-reified.png"
coverAlt: "Title card: What does reified do in Kotlin? Tags: <T>, reified, is T, typeOf."
roadmap:
  topic: reified-type-parameters
  code: true
---

> **In short:** `reified` lets an inline function use its type `T` at runtime, so `T::class`, `is T` and `as T` work. The compiler does it by writing the real class, like `DetailActivity`, into every place you call the function.

Every Android app opens screens like this:

```kotlin
startActivity(Intent(this, DetailActivity::class.java))
```

Say you want a shorter helper, `open<DetailActivity>()`. You write it as a normal generic function, and it doesn't compile.

This post covers why, what `reified` changes in the compiled code, where the type still gets lost, and the limits you should know.

## Why can't a normal generic function use T?

On the JVM, [generic types are erased](https://kotlinlang.org/docs/generics.html#type-erasure) when your code is compiled. `List<String>` and `List<Int>` are both just `List` at runtime. Inside a normal `fun <T> open()`, nobody remembers what `T` was.

So Kotlin stops you. `T::class` gives `cannot use 'T' as reified type parameter`, and `value is T` gives `cannot check for instance of erased type 'T'`.

## How does reified fix it?

Here is the helper, first without `reified` and then with it:

```kotlin
// Almost right: the caller must pass the class
fun <T : Activity> Context.open(screen: Class<T>) {
    startActivity(Intent(this, screen))
}
context.open(DetailActivity::class.java)

// Right: the caller just names the type
inline fun <reified T : Activity> Context.open() {
    startActivity(Intent(this, T::class.java))
}
context.open<DetailActivity>()
```

The first version works, but you still write `::class.java` at every call. That is the problem we wanted to remove.

The second version marks `T` as `reified`, so `T::class.java` is allowed. `T : Activity` means only activities can be passed, so `open<String>()` doesn't compile.

## What does reified write into your compiled code?

Say `showDetails` calls `context.open<DetailActivity>()`. Here it is in Java (Kotlin 2.4.21, shortened):

```java
// The body of open(), copied into showDetails, with T replaced
context.startActivity(new Intent(context, DetailActivity.class));
```

That is the same line you would write by hand. `inline` copies the function body into the caller, as we saw in the [inline functions post](/blog/kotlin-inline-functions/). `reified` adds one more step: while copying, the compiler replaces `T` with the real class from that call. Call `open<SettingsActivity>()` somewhere else, and that copy has `SettingsActivity.class`.

There is no reflection and no hidden `Class` parameter. The function itself still exists in the class file, but with a placeholder and a flag that hides it from Java. It only works once it is copied into a caller.

<picture>
  <source media="(max-width: 640px)" type="image/webp" srcset="/blog/kotlin-reified/kotlin-reified-mobile.webp" width="960" height="2047" />
  <source media="(max-width: 640px)" srcset="/blog/kotlin-reified/kotlin-reified-mobile.png" width="960" height="2047" />
  <source type="image/webp" srcset="/blog/kotlin-reified/kotlin-reified.webp" width="1600" height="751" />
  <img src="/blog/kotlin-reified/kotlin-reified.png" width="1600" height="751" loading="lazy" decoding="async" alt="Diagram: where does the real type come from? Each call gets its own copy of the function body, and the compiler writes the real class into it: open of DetailActivity becomes new Intent with DetailActivity.class, and open of SettingsActivity becomes new Intent with SettingsActivity.class. A plain generic T has no class, so T::class is a compile error. Inside T, the generic part is still erased: isType of List of String only checks for List." />
</picture>

## What can you do with a reified T?

Inside an inline function with `reified T`, you can:

- Get the class with `T::class` or `T::class.java`.
- Check a type with `is T` and `!is T`.
- Cast with `as T` and `as? T`, and the cast is really checked.
- Get the full type with `typeOf<T>()`.
- Pass `T` on to another reified function, like `filterIsInstance<T>()`.

You already use this on Android. In kotlinx.serialization, [`Json.decodeFromString<User>(text)`](https://github.com/Kotlin/kotlinx.serialization/blob/master/core/commonMain/src/kotlinx/serialization/SerialFormat.kt) is `inline` with `reified`, so you name the type once and get a `User` back.

## Where does reified still lose the type?

Inside `T`. If `T` is itself generic, like `List<String>`, the part in angle brackets is still erased:

```kotlin
inline fun <reified T> isType(value: Any): Boolean = value is T

isType<List<String>>(listOf(1, 2))  // true, but these are numbers
```

The copied code checks only `instanceof List`. The list has numbers, not text, but the check passes with no warning. Writing `listOf(1, 2) is List<String>` directly is a compile error, so the `reified` version can hide a mistake the compiler would normally catch.

`T::class` has the same gap: for `List<String>` it gives just `List`. `typeOf<T>()` keeps the whole type, `List<String>`. That is why kotlinx.serialization [builds its serializer from `typeOf<T>()`](https://github.com/Kotlin/kotlinx.serialization/blob/master/core/commonMain/src/kotlinx/serialization/Serializers.kt), and `decodeFromString<List<User>>(text)` knows each item is a `User`.

## What are the limits of reified?

- **Only inline functions.** The real type only exists in the copied code, so [a normal function](https://kotlinlang.org/docs/inline-functions.html#reified-type-parameters) or a class gives `only type parameters of inline functions can be reified`.
- **The caller must know the real type.** Inside `fun <T : Activity> go()`, calling `open<T>()` fails with `cannot use 'T' as reified type parameter`. Every function up the chain needs `reified` too, until one of them names a real class.
- **No `T()`.** `reified` gives you the class, not a way to create one. `T()` gives `type parameter 'T' is not an expression`.
- **No Java callers.** Java can't call a function with a `reified` type parameter.

| Feature | Plain `<T>` | `<reified T>` |
| --- | --- | --- |
| `T::class` | Compile error | Works |
| `value is T` | Compile error | Plain `instanceof` check |
| `value as? T` | Checks nothing, warns | Returns null for a wrong type |
| `typeOf<T>()` | Compile error | Full type, like `List<String>` |
| Check for `List<String>` | Compile error | Checks only `List` |
| Function kind | Any function or class | Inline functions only |
| Java can call it | Yes | No |

## Frequently asked questions

**Does reified use reflection?**
No. `T::class.java` becomes `DetailActivity.class`, and `is T` becomes a plain `instanceof`. You can use reflection with the class if you want, but `reified` itself doesn't.

**Why does `as? T` need reified?**
Without `reified`, `T` is gone, so `as? T` has nothing to check:

```kotlin
fun <T> Any.castOrNull(): T? = this as? T  // warning: unchecked cast

val result: Any? = "Hello".castOrNull<Int>()  // "Hello", not null
```

You asked for an `Int` and got a `String` back. Store it in an `Int?` instead, and the app crashes on that line with a `ClassCastException`. Add `inline` and `reified`, and [`as?`](/blog/kotlin-null-safety/) returns null as you expect.

**Does reified make my app bigger?**
A little, because the body is copied into every call. Keep it to one line that calls a normal function taking a `Class`. That is how [`getSystemService<T>()`](https://github.com/androidx/androidx/blob/androidx-main/core/core/src/main/java/androidx/core/content/Context.kt) works: one line that passes `T::class.java` to `ContextCompat.getSystemService`. Java code can still call the normal function.

## What should you remember?

Generic types are erased, so a plain `T` has no class at runtime. `reified` works because the compiler copies an inline function into each caller and writes the real class there. Use it to replace `::class.java` arguments and for `is T` and `as? T`. Remember that the part inside `T`, like `<String>` in `List<String>`, is still erased, and use `typeOf<T>()` when you need it.

If you want to test yourself, try the [reified interview questions](/interview/kotlin-reified/). This post is the seventeenth topic in Stage 1 of my [Android roadmap](/roadmap/). The previous one is [inline functions](/blog/kotlin-inline-functions/). Next: [What is a fun interface in Kotlin?](/blog/kotlin-fun-interface/)

Where in your code do you still pass `::class.java` by hand?
