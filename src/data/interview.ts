/**
 * Interview questions (/interview/).
 *
 * Two kinds of card:
 * - ladder: an opening question and the follow-ups an interviewer asks next,
 *   each with a junior answer and a senior answer.
 * - output: a short snippet and "What does this print?".
 *
 * `topic` is a roadmap topic id (src/data/roadmap.ts), so each card sits in
 * its roadmap stage and links to the post once it is published.
 */

export type Level = "Junior" | "Mid" | "Senior"

export interface LadderStep {
  question: string
  /** Leave out when the step has one answer; the page then shows a single "Answer". */
  junior?: string
  senior: string
  /** Full page only: a short Kotlin (or Java) snippet for this step. */
  code?: string
  codeLang?: "kotlin" | "java"
  /** Full page only: what the interviewer is really checking. */
  trap?: string
}

/** A ladder with this gets its own page at /interview/<slug>/. */
export interface LadderPage {
  slug: string
  /** Page <title> and heading, written for search. */
  title: string
  description: string
  intro: string
  /** The answer to say out loud in about 30 seconds. */
  sayIt: string
}

interface BaseCard {
  id: string
  topic: string
  level: Level
  /** A short real story from Mayank's own work. */
  story?: string
}

export interface LadderCard extends BaseCard {
  kind: "ladder"
  steps: LadderStep[]
  page?: LadderPage
}

export interface OutputCard extends BaseCard {
  kind: "output"
  question: string
  code: string
  output: string
  why: string
}

export type InterviewCard = LadderCard | OutputCard

export const interviewCards: InterviewCard[] = [
  {
    id: "null-safety-ladder",
    kind: "ladder",
    topic: "null-safety",
    level: "Junior",
    page: {
      slug: "kotlin-null-safety",
      title: "Kotlin null safety interview questions: ?. vs !!, platform types and follow-ups",
      description: "How Kotlin null safety interviews really go: ?. vs !!, when !! is acceptable, platform types from Java, and nullability annotations, with junior and senior answers and code.",
      intro: "This is almost always the first Kotlin question, and the follow-ups are where interviews are won. The opener checks that you know the operators. The follow-ups check whether you understand where null safety stops: at the boundary with Java.",
      sayIt: "Kotlin puts null into the type system: String can't be null, String? can. With a nullable value I use ?. to keep the null visible, ?: to give a default, and a null check so the compiler smart-casts. !! forces the value and crashes if I'm wrong, so I avoid it; when a null really is a bug I use requireNotNull with a message. The gap is Java: unannotated Java values are platform types, so I treat them as nullable at the boundary, or add @Nullable and @NonNull on the Java side so the compiler checks them.",
    },
    steps: [
      {
        question: "What is the difference between ?. and !! in Kotlin?",
        junior: "?. calls the member only if the value is not null, otherwise it gives null. !! throws if the value is null.",
        senior: "?. turns a nullable chain into a nullable result, so the null case stays visible in the type. !! says \"I know better than the compiler\" and moves the failure to runtime as a NullPointerException.",
        code: `val name: String? = user?.name       // null if user is null
val length = name?.length ?: 0       // Elvis gives a default
val forced = name!!.length           // NullPointerException if name is null`,
        trap: "They want to hear that !! moves the failure from compile time to runtime, and that you reach for ?: when there's a sensible default.",
      },
      {
        question: "When is !! acceptable?",
        junior: "When you are sure the value is not null.",
        senior: "Almost never in app code. If I'm sure, I'd rather make the type non-null or use requireNotNull with a message, so the crash explains itself. Tests are the one place I use it freely.",
        code: `// Crashes with no context
val id = intent.getStringExtra("id")!!

// Crashes with a message you can act on
val checkedId = requireNotNull(intent.getStringExtra("id")) {
    "DetailActivity needs an id extra"
}`,
        trap: "\"When I'm sure\" is the answer that gets a follow-up. They're checking whether you know requireNotNull, checkNotNull and error(), and whether you'd rather fix the type than force it.",
      },
      {
        question: "A Kotlin app crashes with a NullPointerException, but the code has no !!. How?",
        junior: "Maybe a Java library returned null.",
        senior: "Platform types. A value from Java without nullability annotations has type String!, so Kotlin lets you treat it as non-null. If Java returns null, it fails where you use it, or at the assignment if you declared the variable as non-null.",
        code: `// Java, no annotations:
// public String getNickname() { return null; }

val nick = javaUser.nickname        // type is String! (platform type)
println(nick.length)                // compiles, crashes at runtime

val safe: String? = javaUser.nickname   // declare it nullable yourself`,
        trap: "This separates people who memorised the operators from people who've debugged a real crash. Bonus points for knowing Kotlin adds a null check where a platform value is assigned to a non-null type.",
      },
      {
        question: "How would you make a Java API safe for Kotlin callers?",
        junior: "Check for null everywhere in Kotlin.",
        senior: "Add nullability annotations such as @Nullable and @NonNull to the Java side. Kotlin reads them and gives proper nullable or non-null types, so the compiler checks every caller.",
        codeLang: "java",
        code: `import androidx.annotation.NonNull;
import androidx.annotation.Nullable;

public class UserRepository {
    @Nullable
    public String findNickname(@NonNull String id) { /* ... */ }
}
// Kotlin now sees: fun findNickname(id: String): String?`,
        trap: "They want a fix at the source, not null checks scattered through Kotlin. It's a senior signal: you fix the boundary once and every caller benefits.",
      },
    ],
  },
  {
    id: "lazy-vs-lateinit-ladder",
    kind: "ladder",
    topic: "lazy-vs-lateinit",
    level: "Mid",
    page: {
      slug: "kotlin-lazy-vs-lateinit",
      title: "Kotlin lazy vs lateinit interview questions",
      description: "Kotlin lazy vs lateinit interview questions: what by does, when each value is set, thread-safety modes, isInitialized, lateinit with Int, and the lazy view trap in a Fragment.",
      intro: "One opener and four harder follow-ups. Each step builds on the last, the way a real interviewer digs.",
      sayIt: "by hands a property's get and set to a delegate object. lazy is a delegate: the first read runs the block, saves the result, and later reads return it. It only works with val and is thread-safe by default with LazyThreadSafetyMode.SYNCHRONIZED. lateinit is not a delegate. It's a plain field for a non-null var that you promise to set before the first read, like a binding in onCreate or an @Inject field. Read it too early and you get UninitializedPropertyAccessException with the property name. It doesn't work with primitive or nullable types, and ::name.isInitialized checks it. Pick lazy when the object can make the value itself, lateinit when something outside hands it in. In a Fragment, don't lazy anything from the view, because the Fragment outlives its view.",
    },
    steps: [
      {
        question: "What is the difference between lazy and lateinit?",
        junior: "lazy is for val and runs the block on first use. lateinit is for var that you assign later.",
        senior: "lazy is a delegate: the first read runs the block and saves the value, so the property makes its own value, once. lateinit is a plain field for a non-null var that your code sets after the constructor, like a binding in onCreate, an @Inject field or a test object in @Before. lazy can't be read too early; lateinit throws UninitializedPropertyAccessException if you do.",
        code: `private lateinit var binding: ActivityCheckoutBinding
private val priceFormat by lazy { NumberFormat.getCurrencyInstance() }`,
        trap: "Saying both are just \"late initialization\". The real difference is who sets the value.",
      },
      {
        question: "What does by do, and how would you write your own delegate?",
        senior: "With by, every read of the property calls the delegate's getValue() and every write calls setValue(). You implement ReadWriteProperty (or ReadOnlyProperty for a val), or write the two operator functions yourself. It's useful when many properties share the same get and set code, like reading and writing SharedPreferences. by viewModels() and by remember { } are delegates too.",
        code: `class BooleanPref(
    private val prefs: SharedPreferences,
    private val key: String,
) : ReadWriteProperty<Any?, Boolean> {
    override fun getValue(thisRef: Any?, property: KProperty<*>) =
        prefs.getBoolean(key, false)
    override fun setValue(thisRef: Any?, property: KProperty<*>, value: Boolean) =
        prefs.edit().putBoolean(key, value).apply()
}

var darkMode by BooleanPref(prefs, "dark_mode")`,
        trap: "Thinking lateinit is a delegate. It isn't: no by, no delegate object, just a field with a null check in the getter.",
      },
      {
        question: "Is lazy thread-safe? What do the three modes do?",
        junior: "Yes.",
        senior: "By default, yes: SYNCHRONIZED uses double-checked locking, so the block runs once and every thread sees the same value. After the first read there's no lock, just a volatile read. PUBLICATION lets several threads run the block at the same time and keeps one result, so the block must be safe to run twice. NONE has no lock and is only safe when one thread uses it. If the block throws, nothing is saved and the next read tries again.",
        code: `val a by lazy { load() }                                  // SYNCHRONIZED
val b by lazy(LazyThreadSafetyMode.PUBLICATION) { load() } // may run more than once
val c by lazy(LazyThreadSafetyMode.NONE) { load() }        // one thread only`,
        trap: "Switching everything to NONE for speed without measuring. The lock is only taken on the first read.",
      },
      {
        question: "Why can't you use lateinit with Int, and how do you check if a lateinit is set?",
        junior: "Kotlin doesn't allow it for primitives. You can use isInitialized.",
        senior: "lateinit uses null in the field to mean \"not set yet\". An Int property compiles to a JVM int, which can't hold null, so the compiler rejects it. Use Delegates.notNull<Int>() or a default value. To check, use ::name.isInitialized, which only works where the field is reachable: the same class, an outer class, or the same file. Needing that check often means the value is optional and should be nullable.",
        code: `lateinit var count: Int        // compile error
var count: Int by Delegates.notNull()

if (::binding.isInitialized) { /* safe to read */ }`,
        trap: "Wrapping every read in isInitialized. That's a nullable type with extra steps.",
      },
      {
        question: "Is this lazy safe in a Fragment?",
        senior: "No. A Fragment outlives its view. When the user goes to another screen and comes back, the Fragment gets a new view, but lazy keeps the TextView from the first one. Updates go to a view nobody sees, and the old view stays in memory. A lateinit set in onViewCreated fixes the wrong view but still holds the old one while the Fragment is in the back stack. A nullable binding set in onViewCreated and cleared in onDestroyView fixes both.",
        code: `// Keeps the first view forever
private val totalText by lazy {
    requireView().findViewById<TextView>(R.id.total)
}`,
        trap: "They're checking if you know lazy lives as long as the object, not as long as the view.",
      },
    ],
  },
  {
    id: "init-blocks-ladder",
    kind: "ladder",
    topic: "init-blocks",
    level: "Mid",
    page: {
      slug: "kotlin-init-block",
      title: "Kotlin init block interview questions",
      description: "Kotlin init block interview questions: when init runs, why a non-null property can be null inside it, lateinit in init, secondary constructors in bytecode, and open calls from a parent.",
      intro: "One opener and four harder follow-ups. Each step builds on the last, the way a real interviewer digs.",
      sayIt: "An init block runs every time an object is created, as part of the primary constructor. Properties in the class header are set first. Then property initializers and init blocks run from top to bottom, in the order they are written, mixed together. So a property declared below an init block is still empty, null or zero, while that block runs. A secondary constructor calls the primary one first, so its own body runs last. In bytecode there is no init method: the code sits inside the primary constructor, once. The parent class is set up before the child, so an open function called from the parent's init sees the child's properties empty.",
    },
    steps: [
      {
        question: "When does an init block run?",
        junior: "When an object is created, after the constructor.",
        senior: "Every time an object is created, as part of the primary constructor. Properties in the class header are set first. Then property initializers and init blocks run from top to bottom, in the order they are written, mixed together. A class can have any number of init blocks.",
        code: `class Email(val value: String) {
    init {
        require("@" in value) { "Not an email: $value" }
    }
}`,
        trap: "Saying init runs after all the properties are set. It runs between them.",
      },
      {
        question: "How can a property of type String be null inside init?",
        senior: "If it is declared below the init block, its line hasn't run yet, so the field still holds the JVM default, which is null. Reading it directly is a compile error (variable must be initialized), but reading it through a function call compiles and returns null. The fix is to declare properties above the init block that uses them.",
        code: `class Profile(name: String) {
    init { println(describe()) }      // greeting = null
    val greeting: String = "Hi, $name"
    fun describe() = "greeting = $greeting"
}`,
        trap: "Thinking Kotlin's null safety protects you during construction.",
      },
      {
        question: "Can an init block read a lateinit property?",
        senior: "It compiles, with no error and no warning. If nothing set the property yet, creating the object throws UninitializedPropertyAccessException. If the init block sets it first and reads it after, it works, and the compiler then says lateinit isn't needed.",
        code: `class Settings {
    lateinit var theme: String
    init { println(theme) } // throws at runtime
}`,
        trap: "Saying it's a compile error.",
      },
      {
        question: "With a secondary constructor, where does the init code end up in bytecode?",
        senior: "Only in the primary constructor, once. There is no init() method. The secondary constructor calls this(...) first, so all init code runs, and then its own body runs. The compiler copies init code into a secondary constructor only when the class has no primary constructor and that constructor calls super(...).",
        code: `// Decompiled
public Download(String url) { super(); this.url = url; System.out.println("init: " + url); }
public Download() { this("https://example.com/file.zip"); System.out.println("secondary body"); }`,
        codeLang: "java",
        trap: "Saying init is copied into every constructor.",
      },
      {
        question: "What happens if a parent's init block calls an open function?",
        senior: "The parent class is set up before any of the child's properties. If the parent's init calls an open function that the child overrides, the child's version runs while its properties are still empty, so a non-null String can come back null. The compiler doesn't warn. The Kotlin docs say to avoid open members in constructors, property initializers and init blocks.",
        code: `open class Screen {
    init { println("title = \${title()}") }
    open fun title(): String = "Untitled"
}
class HomeScreen : Screen() {
    private val name = "Home"
    override fun title() = name
}
HomeScreen() // title = null`,
        trap: "Calling open functions from a base class init block.",
      },
    ],
  },
  {
    id: "fun-interfaces-ladder",
    kind: "ladder",
    topic: "fun-interfaces",
    level: "Mid",
    page: {
      slug: "kotlin-fun-interface",
      title: "Kotlin fun interface interview questions",
      description: "Kotlin fun interface interview questions: SAM conversion, why your own interface needs fun, the compiled code, the Handler removeCallbacks trap, and fun interface vs function type.",
      intro: "One opener and four harder follow-ups. Each step builds on the last, the way a real interviewer digs.",
      sayIt: "A SAM interface has exactly one abstract function. SAM conversion lets you pass a lambda where such an interface is expected. Java interfaces like Runnable and View.OnClickListener get it for free; a Kotlin interface needs the fun modifier, added in Kotlin 1.4. @FunctionalInterface doesn't do it, and abstract classes never get it. Since Kotlin 1.5 the conversion compiles to invokedynamic with no extra class file, and a fun interface keeps an Int as a plain int, while (Int) -> Unit boxes it. Each conversion makes a new object, so passing a () -> Unit value to postDelayed and then removeCallbacks removes nothing; create the Runnable once. Use a function type for simple callbacks, and a fun interface when it needs a name, extra functions, Java callers or no boxing.",
    },
    steps: [
      {
        question: "What is a SAM interface, and why does setOnClickListener { } work?",
        junior: "Because Kotlin supports lambdas.",
        senior: "SAM means Single Abstract Method: an interface with exactly one function without a body, like Runnable or View.OnClickListener. Kotlin converts a lambda into an object of that interface, which is called SAM conversion. For Java interfaces it always works, so you don't need object : View.OnClickListener { override fun onClick(...) }. It only works for interfaces, not abstract classes.",
        trap: "Saying setOnClickListener takes a Kotlin function type.",
      },
      {
        question: "You declare your own listener interface and the lambda doesn't compile. Why, and how do you fix it?",
        senior: "A plain Kotlin interface doesn't get SAM conversion. Mark it fun interface (Kotlin 1.4+). It must have exactly one abstract function; other functions with a body are fine, but no abstract properties and no type parameter on the abstract function. Putting Java's @FunctionalInterface on a Kotlin interface doesn't help: the lambda still fails with argument type mismatch.",
        code: `fun interface OnRetryListener {
    fun onRetry(attempt: Int)
}

errorView.setOnRetryListener { attempt -> retry(attempt) }`,
        trap: "Saying @FunctionalInterface enables SAM conversion for a Kotlin interface.",
      },
      {
        question: "What does a SAM conversion compile to?",
        senior: "Since Kotlin 1.5 it uses invokedynamic with LambdaMetafactory: the lambda body becomes a private static method and the interface object is created at runtime, with no extra class file. Older versions made an anonymous class, and D8 still turns indy into small classes on Android. A fun interface keeps primitives: onRetry(int) takes a plain int, while (Int) -> Unit goes through Function1 and boxes it.",
        trap: "Saying every SAM lambda becomes an anonymous inner class in your build.",
      },
      {
        question: "Why does this removeCallbacks call not remove the refresh?",
        senior: "refresh is a () -> Unit, not a Runnable. Every time it's passed where a Runnable is expected, Kotlin wraps it in a new Runnable. postDelayed gets one object and removeCallbacks gets another, and removeCallbacks looks for the exact object posted, so nothing is removed and there is no warning. Create it once with Runnable { loadNews() } and pass that. For a task that reposts itself, use object : Runnable, because this inside a lambda is the outer class.",
        code: `val refresh = { loadNews() }
handler.postDelayed(refresh, 30_000)
handler.removeCallbacks(refresh)  // removes nothing

val refresh = Runnable { loadNews() }  // fix: one object`,
        trap: "Saying the same lambda variable always gives the same Runnable.",
      },
      {
        question: "When do you choose a fun interface over a function type?",
        senior: "Use a function type like (Int) -> Unit when you just need any function with that shape; it's lighter to write and works with lambdas and references. Use a fun interface when the callback needs a name in errors and Java, extra functions with a body, Java callers (a (String) -> Unit parameter forces Java to return Unit.INSTANCE), or no boxing on a call that runs very often.",
        trap: "Saying a fun interface is always better, or that a function type works the same from Java.",
      },
    ],
  },
  {
    id: "reified-type-parameters-ladder",
    kind: "ladder",
    topic: "reified-type-parameters",
    level: "Mid",
    page: {
      slug: "kotlin-reified",
      title: "Kotlin reified interview questions",
      description: "Kotlin reified interview questions: type erasure, replacing ::class.java with reified, what the compiled code shows, nested generics like List<String>, and the limits.",
      intro: "One opener and four harder follow-ups. Each step builds on the last, the way a real interviewer digs.",
      sayIt: "Generic types are erased on the JVM, so a plain T can't be used in T::class or is T. reified lets an inline function use T at runtime: the compiler copies the body into each call and writes the real class where T was. So context.open<DetailActivity>() compiles to startActivity(new Intent(context, DetailActivity.class)), with no reflection and no Class parameter. Without reified, as? T checks nothing and a wrong type gets through. The generic part inside T is still erased: isType<List<String>>(listOf(1, 2)) returns true, with no warning. typeOf<T>() keeps the whole type, which is how kotlinx.serialization handles List<User>. reified only works on inline functions, the caller must pass a real type (not a plain T), T() is not allowed, and Java can't call the function.",
    },
    steps: [
      {
        question: "Why can't a normal generic function use T::class or value is T?",
        junior: "Because Kotlin doesn't allow it.",
        senior: "Because generic types are erased on the JVM. List<String> and List<Int> are both just List at runtime, and inside a normal fun <T> open() nobody remembers what T was. So T::class gives cannot use 'T' as reified type parameter, and value is T gives cannot check for instance of erased type 'T'. The old way around it is to pass a Class<T> yourself.",
        trap: "Saying Kotlin keeps generic types at runtime.",
      },
      {
        question: "How would you write open<DetailActivity>() to start a screen?",
        senior: "Make it inline and mark T as reified, so T::class.java is allowed. The bound T : Activity means only activities can be passed. Without reified, the caller has to pass DetailActivity::class.java at every call.",
        code: `inline fun <reified T : Activity> Context.open() {
    startActivity(Intent(this, T::class.java))
}

context.open<DetailActivity>()`,
        trap: "Writing it as a normal generic function and expecting T::class.java to compile.",
      },
      {
        question: "What does the compiled code look like at the call site?",
        senior: "inline copies the body into the caller, and reified replaces T with the real class while copying. open<DetailActivity>() becomes the same line you would write by hand, and open<SettingsActivity>() elsewhere gets SettingsActivity.class. There is no reflection and no hidden Class parameter. The function itself still exists in the class file with a placeholder, marked synthetic, so Java can't call it.",
        code: `// open<DetailActivity>() copied into the caller (Kotlin 2.4.21, decompiled)
context.startActivity(new Intent(context, DetailActivity.class));`,
        codeLang: "java",
        trap: "Saying reified uses reflection, or that the function disappears from the class file.",
      },
      {
        question: "Does reified keep List<String> at runtime?",
        senior: "Only partly. T itself is real, but its own type arguments are still erased. isType<List<String>>(listOf(1, 2)) returns true, because the check is only instanceof List, and there is no warning. Writing listOf(1, 2) is List<String> directly is a compile error, so reified can hide a mistake. T::class gives just List. typeOf<T>() keeps the whole type, which is why kotlinx.serialization builds its serializer from typeOf<T>() and decodeFromString<List<User>>() works.",
        code: `inline fun <reified T> isType(value: Any): Boolean = value is T

isType<List<String>>(listOf(1, 2))  // true, but these are numbers`,
        trap: "Saying reified keeps every generic type, nested ones included.",
      },
      {
        question: "What are the limits of reified?",
        senior: "It only works on inline functions; a normal function or a class gives only type parameters of inline functions can be reified. The caller must pass a real type: calling it with a plain T gives cannot use 'T' as reified type parameter, so reified spreads up the chain. T() is not allowed, because reified gives you the class, not a constructor. Java can't call it. And the body is copied into every call, so keep it to one line that calls a normal function taking a Class, the way getSystemService<T>() calls ContextCompat.getSystemService(this, T::class.java).",
        trap: "Saying you can create an instance with T().",
      },
    ],
  },
  {
    id: "inline-and-reified-ladder",
    kind: "ladder",
    topic: "inline-and-reified",
    level: "Mid",
    page: {
      slug: "kotlin-inline-functions",
      title: "Kotlin inline function interview questions",
      description: "Kotlin inline function interview questions: what inline copies, when not to use it, non-local returns, suspend calls in repeat, noinline, crossinline and reified.",
      intro: "One opener and four harder follow-ups. Each step builds on the last, the way a real interviewer digs.",
      sayIt: "inline copies a function and its lambda arguments into each call site, so no lambda object is created and there is no invoke call. Use it for small functions that take a lambda. Don't use it for big functions, because the body is copied everywhere, or for functions without lambda parameters, where the compiler warns that the gain is insignificant. Inline functions can't be recursive or open, and a public one can't use private or internal code (mark internal code @PublishedApi to allow it). Because the lambda's code lands in the caller, it can use a non-local return and call suspend functions, which is why repeat and forEach work in coroutines. noinline keeps one lambda as an object you can store. crossinline lets a lambda run inside another object, like a Runnable, and blocks return in it. reified keeps a generic type at runtime and only works on inline functions.",
    },
    steps: [
      {
        question: "What does the inline keyword do?",
        junior: "It makes a function faster.",
        senior: "It asks the compiler to copy the function body and its lambda arguments into every call site. The source stays the same; only the compiled code changes. There is no lambda object and no invoke call. That matters most for small helpers called often, like a logging helper or map.",
        code: `inline fun logDebug(enabled: Boolean, message: () -> String) {
    if (enabled) println(message())
}

fun saveUser(name: String, enabled: Boolean) {
    logDebug(enabled) { "Saving $name" }  // becomes: if (enabled) println("Saving " + name)
}`,
        trap: "Saying inline makes every function faster.",
      },
      {
        question: "When should you not use inline?",
        senior: "On big functions, because the body is copied into every call site and the app grows. On functions with no lambda parameter, because there is nothing to save; the compiler warns that the expected performance impact is insignificant. Inline functions also can't be recursive or open (both are compile errors in Kotlin 2.4.21), and a public inline function can't use private or internal code. To allow internal code, mark it @PublishedApi.",
        trap: "Saying a recursive inline function only gives a warning, or that private inline functions are the problem. The real limit is public inline functions touching non-public code.",
      },
      {
        question: "What can a lambda do only when it is passed to an inline function?",
        senior: "Two things. It can use a plain return to leave the outer function, which is a non-local return. And it can call suspend functions when the caller is a suspend function, because after inlining the call is just a line in the caller. That is why repeat, forEach and map work inside coroutines without knowing about coroutines. The lambda is not a suspend lambda.",
        code: `fun firstNegative(prices: List<Int>): Int? {
    prices.forEach { if (it < 0) return it }  // leaves firstNegative
    return null
}`,
        trap: "Saying repeat takes a suspend lambda.",
      },
      {
        question: "What are noinline and crossinline for?",
        senior: "inline applies to every lambda parameter by default. noinline keeps one lambda as a normal object, so you can store it or pass it on; by viewModels() marks its factory lambda noinline for this reason. crossinline is for a lambda you call inside another object, like a Runnable. That object may run after the caller has returned, so crossinline blocks return inside the lambda.",
        code: `inline fun runLater(crossinline action: () -> Unit): Runnable =
    Runnable { action() }`,
        trap: "Mixing them up: noinline is about storing a lambda, crossinline is about returning from it.",
      },
      {
        question: "What does reified do, and why does it need inline?",
        senior: "Generic types are erased at runtime, so value is T doesn't compile in a normal generic function. An inline function is copied into each caller, where the real type is known, so it can mark T as reified and use is T, as T or T::class. by viewModels<MainViewModel>() and getSystemService<ConnectivityManager>() use this. Java can't call a function with a reified type parameter.",
        code: `inline fun <reified T> List<Any>.countOf(): Int = count { it is T }

listOf("Email", 42, "Phone").countOf<String>()  // 2`,
        trap: "Saying reified works on any generic function.",
      },
    ],
  },
  {
    id: "higher-order-functions-ladder",
    kind: "ladder",
    topic: "higher-order-functions",
    level: "Mid",
    page: {
      slug: "kotlin-higher-order-functions",
      title: "Kotlin higher-order function interview questions",
      description: "Kotlin higher-order function interview questions: function types, what a lambda becomes in bytecode since Kotlin 2.0, boxing through Function1, capturing lambdas, and what inline changes.",
      intro: "One opener and four harder follow-ups. Each step builds on the last, the way a real interviewer digs.",
      sayIt: "A higher-order function takes a function as a parameter, returns one, or both. The parameter has a function type like (Int) -> Int. On the JVM that type becomes Function1<Integer, Integer>, and because Function1 is generic, an Int is boxed on the way in and unboxed on the way out. Since Kotlin 2.0, a lambda is compiled with invokedynamic: its body is a private static method and no extra class is generated. A lambda that captures nothing is one shared object. A lambda that captures a variable is a new object on every call. Marking the higher-order function inline copies the function and the lambda into the caller, so there is no object, no invoke call and no boxing. Keep inline for small functions that take a lambda.",
    },
    steps: [
      {
        question: "What is a higher-order function?",
        junior: "A function that takes a lambda.",
        senior: "A function that takes another function as a parameter, returns a function, or both. The parameter or return type is a function type, like (Int) -> Int. map, filter, setOnClickListener and launch are all higher-order functions. The benefit is that you write the fixed steps once and the caller passes in the part that changes.",
        code: `fun finalPrice(price: Int, discount: (Int) -> Int): Int {
    return discount(price)
}

finalPrice(80) { it - 10 }   // 70`,
        trap: "Mixing up the lambda, which is the value, with the higher-order function, which takes it.",
      },
      {
        question: "What does a function type like (Int) -> Int become in bytecode?",
        senior: "An interface from the standard library, Function1<Integer, Integer>, with one method, invoke. Function0 is for no parameters, Function2 for two, and so on. Function1 is generic, so the Int is boxed into an Integer on the way in and unboxed on the way out. Some decompilers hide the Integer.valueOf call, but javap shows it.",
        code: `// Kotlin 2.4.21, as javap shows it
public static final int finalPrice(int price, Function1<? super Integer, Integer> discount) {
    return ((Number) discount.invoke(Integer.valueOf(price))).intValue();
}`,
        codeLang: "java",
        trap: "Reading a decompiled invoke(price) and saying the call costs nothing.",
      },
      {
        question: "Is every lambda compiled into an anonymous class?",
        senior: "Not since Kotlin 2.0. The compiler puts the lambda body in a private static method and creates the Function1 object at runtime with invokedynamic and LambdaMetafactory, so no extra class file is generated. -Xlambdas=class or @JvmSerializableLambda bring back the old class. A function reference like ::halfPrice still gets a small class in Kotlin 2.4.21. On Android, D8 turns invokedynamic lambdas back into classes when it builds the app.",
        trap: "Giving the pre-2.0 answer, anonymous class, as if nothing changed.",
      },
      {
        question: "Does a lambda create a new object every time?",
        senior: "It depends on what it uses. A lambda that captures nothing is one object, created once and reused. A lambda that captures a local variable is a new object on every call, because the object has to hold that value.",
        code: `fun noCapture() = finalPrice(80) { it / 2 }       // one shared object
fun withCapture(off: Int) = finalPrice(80) { it - off } // new object per call`,
        trap: "Saying lambdas are always free, or always allocate.",
      },
      {
        question: "What does inline change, and when shouldn't you use it?",
        senior: "inline copies the function and its lambda arguments into each call site. There is no Function1 object, no invoke call and no boxing. The lambda body runs on a local variable, so it isn't folded into one constant. Because the body is copied everywhere, keep inline for small functions that take a lambda. You also can't store an inline lambda parameter; the compiler asks for noinline.",
        code: `inline fun applyToAll(prices: IntArray, rule: (Int) -> Int) {
    for (i in prices.indices) prices[i] = rule(prices[i])
}

applyToAll(prices) { it - off }  // becomes a plain loop: prices[i] = prices[i] - off`,
        trap: "Saying inline makes every function faster and should go everywhere.",
      },
    ],
  },
  {
    id: "visibility-modifiers-ladder",
    kind: "ladder",
    topic: "visibility-modifiers",
    level: "Mid",
    page: {
      slug: "kotlin-visibility-modifiers",
      title: "Kotlin visibility modifiers interview questions",
      description: "Kotlin visibility modifiers interview questions: public, private, protected and internal, top-level private, what a module is, tests and internal, and what internal becomes in bytecode.",
      intro: "One opener and four harder follow-ups. Each step builds on the last, the way a real interviewer digs.",
      sayIt: "Kotlin has four visibility modifiers. public is the default and means everyone. private means the same class, or the same file for top-level code. protected means the class and its subclasses, and it can't be used at the top level. internal means the same module, like one Gradle module, and tests in src/test of that module can use it too. Kotlin has no package-private. The JVM has no module rule, so internal compiles to public. Internal members of classes get the module name added, like sendRequest$network, but a top-level internal function keeps its name. Java doesn't check internal, so Java code can call it. @JvmSynthetic hides it from Java.",
    },
    steps: [
      {
        question: "What are the visibility modifiers in Kotlin, and which one is the default?",
        junior: "public, private, protected and internal. The default is public.",
        senior: "public is the default and means everyone. private means the same class, or the same file for a top-level declaration. protected means the class and its subclasses. internal means the same module. Unlike Java, there is no package-private, and the default is public, not package-only.",
        code: `fun isSameEmail(a: String, b: String) = ...   // public by default
private fun normalize(email: String) = ...      // this file only
internal fun buildUserAgent(version: String) = ... // this module only`,
        trap: "Saying the default is package-private, like Java.",
      },
      {
        question: "What does private mean at the top of a file, and can you write protected there?",
        senior: "A top-level private declaration can be used anywhere in that file and nowhere else, even in the same package. protected isn't allowed at the top level, because there is no class for a subclass to extend. The compiler says modifier 'protected' is not applicable to 'top level function'.",
        code: `// EmailUtils.kt
private fun normalize(email: String) = email.trim().lowercase()

protected fun nope() = 1 // compile error`,
        trap: "Thinking top-level private means \"private to the package\".",
      },
      {
        question: "What is a module for internal, and can unit tests use internal code?",
        junior: "A module is a Gradle module. Tests can use it.",
        senior: "A module is a set of Kotlin files compiled together: a Gradle source set, a Maven project or an IntelliJ module. On Android, think of each Gradle module like :core:network. Tests in src/test of the same module can use its internal code, because Gradle passes the main code to the test compile as a friend. Another module, like :feature:checkout, gets a compile error.",
        trap: "Thinking internal means \"same package\", or that it does anything in a single-module app.",
      },
      {
        question: "What does internal look like in bytecode?",
        senior: "The JVM only knows public, protected, package-private and private, so internal compiles to public. Internal members of a class or object get the module name added: sendRequest becomes sendRequest$network, and dashes in the module name become underscores. A top-level internal function keeps its plain name. Public members of an internal class keep their names too.",
        code: `// Decompiled, module "network"
public static final String buildUserAgent(String version)   // top level: same name
public final String sendRequest$network(String path)        // class member: renamed`,
        codeLang: "java",
        trap: "Saying every internal function gets a mangled name. Top-level functions don't.",
      },
      {
        question: "Can Java code call an internal function? How would you stop it?",
        senior: "Yes. Only the Kotlin compiler checks internal. javac doesn't read Kotlin metadata, so Java in another module can call a top-level internal function by its plain name, and a member by its $module name. If Java must stay out, add @JvmSynthetic: javac then can't see the function, and Kotlin in the same module still calls it. None of this is security: reflection can reach everything.",
        code: `@JvmSynthetic
internal fun buildUserAgent(version: String) = "MyApp/$version"`,
        trap: "Treating internal or private as a way to hide secrets.",
      },
    ],
  },
  {
    id: "data-class-ladder",
    kind: "ladder",
    topic: "data-classes",
    level: "Junior",
    page: {
      slug: "kotlin-data-class",
      title: "Kotlin data class interview questions",
      description: "Kotlin data class interview questions: what data generates, body properties and equals, shallow copy with StateFlow, private constructors and copy(), and var in hash keys.",
      intro: "One opener and four harder follow-ups. Each step builds on the last, the way a real interviewer digs.",
      sayIt: "A data class is a final class where the compiler writes equals, hashCode, toString, copy and componentN from the primary constructor properties. Body properties don't count, and copy is shallow, which matters with mutable lists and StateFlow. If the constructor is private, add @ConsistentCopyVisibility.",
    },
    steps: [
      {
        question: "What does the data keyword add to a class?",
        junior: "It generates equals(), hashCode(), toString(), copy() and component1()..componentN(), so two objects with the same values are equal.",
        senior: "Same five, but only from primary constructor properties. The class stays final, and it must have at least one val/var constructor parameter. You can override equals/hashCode/toString, but not copy or componentN.",
        trap: "That you know it is code generation, not a new kind of class.",
      },
      {
        question: "Are these two orders equal?",
        senior: "true. isSeen is in the body, so equals() ignores it. toString() hides it, and a.copy().isSeen is false.",
        code: `data class CartItem(val name: String, val price: Int)
data class Order(val id: String, val items: List<CartItem>) {
    var isSeen: Boolean = false
}

val items = listOf(CartItem("Lassi", 60))
val a = Order("A1", items).apply { isSeen = true }
val b = Order("A1", items)
println(a == b)   // ?`,
        trap: "The trap is saying false because \"the objects are different\".",
      },
      {
        question: "The cart screen doesn't update. Why?",
        junior: "The list was changed in place, so the new state looks equal to the old one and StateFlow skips it.",
        senior: "add() changes the list inside the current state. copy() is shallow, so the new state points to that same list and equals() returns true. StateFlow drops a value equal to the current one, so collectors never see it. Fix: read-only List and state.update { it.copy(items = it.items + item) }, which builds a new list.",
        code: `data class CartState(val items: MutableList<CartItem>)
val state = MutableStateFlow(CartState(mutableListOf()))  // in the ViewModel
val item = CartItem("Lassi", 60)

val old = state.value
old.items.add(item)
state.value = old.copy()`,
        trap: "In-place mutation + shallow copy + equality-based conflation, a real production bug.",
      },
      {
        question: "A data class has a private constructor. What's the problem?",
        senior: "The generated copy() is public, so it skips the 1..50 check in of(). Since Kotlin 2.0.20 the compiler warns about this; as of Kotlin 2.4.21 (November 2026) it is still a warning (KT-11914). @ConsistentCopyVisibility makes copy() private now; @ExposedCopyVisibility keeps it public and silences the warning on the class.",
        code: `data class Coupon private constructor(val percent: Int) {
    companion object {
        fun of(percent: Int): Coupon? =
            if (percent in 1..50) Coupon(percent) else null
    }
}

val coupon = Coupon.of(20)!!
val tooBig = coupon.copy(percent = 90)`,
      },
      {
        question: "Why prefer val in a data class you put in a set or use as a map key?",
        senior: "hashCode() uses the properties. When a var changes after the object is in a HashSet or HashMap, its hash changes, so the lookup goes to the wrong bucket and can't find an object that is still inside.",
        code: `data class Tag(var label: String)

val tag = Tag("veg")
val tags = hashSetOf(tag)
tag.label = "spicy"
println(tags.contains(tag))   // false, but tags.size is still 1`,
      },
    ],
  },
  {
    id: "sealed-class-ladder",
    kind: "ladder",
    topic: "sealed-vs-enum",
    level: "Mid",
    page: {
      slug: "kotlin-sealed-class",
      title: "Kotlin sealed class interview questions",
      description: "Kotlin sealed class interview questions: why sealed types fit UI state, exhaustive when and the else trap, where subclasses can live, indirect subclasses, and sealed class vs sealed interface.",
      intro: "One opener and four harder follow-ups. Each step builds on the last, the way a real interviewer digs.",
      sayIt: "A sealed class or interface has a closed list of subtypes, so a when over it can be checked for every case. Direct subtypes must be in the same module and package; indirect ones can live anywhere. Avoid else on a sealed when, because it hides new cases. Use a sealed interface by default, and a sealed class when subtypes share constructor data.",
    },
    steps: [
      {
        question: "What is a sealed class, and why use one for screen state?",
        junior: "It's a class with a fixed list of subclasses, so a when over it needs no else.",
        senior: "It's a type whose subtypes are all known at compile time. For screen state it replaces flags like isLoading + error + order, where wrong mixes are possible, with one value that is exactly Loading, Ready or Failed. The compiler then checks every when covers all of them.",
        trap: "That you see the real benefit: impossible states can't be written, and the compiler checks every when.",
      },
      {
        question: "You add a Cancelled state. Which function still compiles?",
        senior: "titleA still compiles, and a cancelled order now shows \"Loading\". titleB fails with \"'when' expression must be exhaustive. Add the 'is Cancelled' branch or an 'else' branch.\" That error is what you want: it lists every place that needs a decision.",
        code: `sealed interface OrderUiState {
    data object Loading : OrderUiState
    data class Ready(val total: Int) : OrderUiState
    data class Failed(val message: String) : OrderUiState
    data class Cancelled(val reason: String) : OrderUiState  // new
}

fun titleA(state: OrderUiState) = when (state) {
    is OrderUiState.Ready -> "Your order"
    is OrderUiState.Failed -> "Something went wrong"
    else -> "Loading"
}

fun titleB(state: OrderUiState) = when (state) {
    OrderUiState.Loading -> "Loading"
    is OrderUiState.Ready -> "Your order"
    is OrderUiState.Failed -> "Something went wrong"
}`,
        trap: "Seeing that else on a sealed type switches off the exhaustiveness check.",
      },
      {
        question: "Where can the direct subclasses of a sealed class live?",
        junior: "In the same file.",
        senior: "In the same module and the same package, in any file, top-level or nested. Another package fails with \"A class can only extend a sealed class or interface declared in the same package\"; another module fails even with the same package name. Local classes and anonymous objects can't extend it. \"Same file\" was the rule before Kotlin 1.5.",
        trap: "The junior answer is the pre-1.5 rule. Knowing the module part matters in a multi-module app.",
      },
      {
        question: "This class is in another module. Does it compile, and is the when still exhaustive?",
        senior: "Yes to both. The same-module and same-package rule only applies to direct subclasses. Pending is open, so UpiPending can extend it from anywhere. The is PaymentResult.Pending branch also covers UpiPending. Make Pending sealed if you want that level closed too.",
        code: `// :core:model
sealed class PaymentResult(val orderId: String) {
    class Paid(orderId: String, val receiptUrl: String) : PaymentResult(orderId)
    class Declined(orderId: String, val reason: String) : PaymentResult(orderId)
    open class Pending(orderId: String) : PaymentResult(orderId)
}

// :feature:checkout
class UpiPending(orderId: String) : PaymentResult.Pending(orderId)

fun label(r: PaymentResult) = when (r) {
    is PaymentResult.Paid -> "Paid"
    is PaymentResult.Declined -> r.reason
    is PaymentResult.Pending -> "Waiting for \${r.orderId}"
}`,
        trap: "Direct vs indirect subclasses: the closed list is only one level deep.",
      },
      {
        question: "Sealed class or sealed interface: which would you pick, and when?",
        junior: "Sealed interface for UI state, sealed class when you need a constructor.",
        senior: "A sealed class can hold constructor data and logic shared by every subtype, like orderId, but a type can extend only one class. A sealed interface has no stored state, but one type can implement several, so it can be in two closed lists, and an enum can implement it. Default to a sealed interface; use a sealed class when subtypes share constructor data.",
        code: `sealed interface CartEvent
sealed interface AnalyticsEvent

data class ItemAdded(val name: String) : CartEvent, AnalyticsEvent
enum class SortOrder : CartEvent { PRICE, RATING }`,
      },
    ],
  },
  {
    id: "inner-vs-nested-ladder",
    kind: "ladder",
    topic: "inner-vs-nested-classes",
    level: "Mid",
    page: {
      slug: "kotlin-inner-vs-nested-class",
      title: "Kotlin inner vs nested class interview questions",
      description: "Kotlin inner vs nested class interview questions: what inner adds, the hidden this$0 field, why a nested class can't read outer members, Activity leaks, and when lambdas capture the outer class.",
      intro: "One opener and four harder follow-ups. Each step builds on the last, the way a real interviewer digs.",
      sayIt: "A nested class has no link to an outer object; it compiles to a static nested class. An inner class keeps a hidden this$0 reference to its outer object, which lets it use outer members but also keeps the outer object alive. That's how an inner listener given to a long-lived object leaks an Activity. The fix is matching lifetimes, for example removing the listener in onStop.",
    },
    steps: [
      {
        question: "What is the difference between a nested class and an inner class in Kotlin?",
        junior: "An inner class can use the outer class's members. A nested class can't.",
        senior: "A nested class has no link to any outer object. It compiles to a static nested class, and you create it with Outer.Nested(). An inner class belongs to one outer object: the compiler adds a hidden this$0 field, you create it with outer.Inner(), and inside it this@Outer reads that field. Kotlin makes nested the default; Java does the opposite.",
        trap: "That you know where the access comes from: a hidden reference, not magic. That reference is also the cost.",
      },
      {
        question: "This doesn't compile. Why, and what are two ways to fix it?",
        senior: "DeliveryStop is nested, so it has no OrderTracker object to read orderId from. The error is \"Outer class ... of non-inner class cannot be used as receiver\". Fix 1: mark it inner, then create it with tracker.DeliveryStop(...). Fix 2, often better: keep it nested and pass orderId in as a constructor parameter, so it doesn't hold the whole tracker.",
        code: `class OrderTracker(val orderId: String) {
    class DeliveryStop(val name: String) {
        fun label() = "$name for order $orderId"   // error
    }
}`,
        trap: "Whether you reach for inner by reflex, or ask if the class really needs the whole outer object.",
      },
      {
        question: "What does the compiler generate for an inner class?",
        junior: "A reference to the outer class.",
        senior: "A non-static class with a field this$0 (package-private and synthetic) that points to the outer object. The constructor gets the outer object as an extra first parameter, so outer.Inner() becomes new Inner(outer). If the inner class uses a private outer member, Kotlin also adds synthetic access$ helper methods in the outer class. You can see all of it in Android Studio: Tools > Kotlin > Show Kotlin Bytecode > Decompile.",
        trap: "Reading the bytecode, not just the docs. Senior candidates can describe the constructor change.",
      },
      {
        question: "Does this leak the Activity? Would making StatusUpdater a nested class fix it?",
        senior: "Yes, it leaks. OrderUpdates lives as long as the app, it holds the listener, and the listener's this$0 holds the Activity and its views. Every rotation leaves one more Activity in memory. Making it nested and passing statusText doesn't fix it, because a View holds its Context, which is the Activity. The fix is the lifetime: add the listener in onStart and remove it in onStop, or expose a Flow and collect it with repeatOnLifecycle.",
        code: `object OrderUpdates {
    private val listeners = mutableListOf<StatusListener>()
    fun add(listener: StatusListener) { listeners += listener }
    fun remove(listener: StatusListener) { listeners -= listener }
}

class OrderTrackingActivity : AppCompatActivity() {
    private lateinit var statusText: TextView

    inner class StatusUpdater : StatusListener {
        override fun onStatus(status: String) { statusText.text = status }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        OrderUpdates.add(StatusUpdater())
    }
}`,
        trap: "\"Use a nested class\" is the textbook answer. The real question is whether the object outlives its outer object.",
      },
      {
        question: "Does every lambda or object : expression hold the outer class?",
        junior: "Yes, like an anonymous class in Java.",
        senior: "No. In Kotlin, a lambda or an object : expression only captures the outer object if its body uses something from it. Here the first Runnable gets no this$0 field; the second one does, because it reads title. One stray property inside a callback is enough to pull the whole Activity in.",
        code: `class Screen(val title: String) {
    fun quiet() = object : Runnable {
        override fun run() { println("hi") }       // no this$0
    }
    fun capturing() = object : Runnable {
        override fun run() { println(title) }      // holds Screen
    }
}`,
        trap: "Knowing Kotlin differs from old Java anonymous classes, and that capture depends on what the body uses.",
      },
    ],
  },
  {
    id: "enum-class-ladder",
    kind: "ladder",
    topic: "enum-classes",
    level: "Mid",
    page: {
      slug: "kotlin-enum-class",
      title: "Kotlin enum class interview questions",
      description: "Kotlin enum class interview questions: per-constant behavior, why an enum can't extend a class, entries vs values(), and why saving ordinal or name breaks after an update.",
      intro: "One opener and four harder follow-ups. Each step builds on the last, the way a real interviewer digs.",
      sayIt: "An enum is a fixed list of single objects known at compile time. Each constant can carry constructor values and its own behavior, and an enum can implement interfaces, but it can't extend a class because it already extends Enum. A when over an enum is checked for every constant. Use entries, not values(), which copies an array on every call. Never save ordinal or name: save your own fixed code and map unknown codes to null with a fromCode() function.",
    },
    steps: [
      {
        question: "When would you use an enum class instead of a sealed class?",
        junior: "When I have a fixed list of constants, like statuses.",
        senior: "When every option has the same shape and its values are known when you write the code, like order statuses or sort orders. Each constant is a single object. When options need their own runtime data, like an error message or a list of items, use a sealed class, because an enum constant can't hold data that only exists at runtime.",
        trap: "Whether you can say what an enum can't do, not just what it is.",
      },
      {
        question: "Can each enum constant have its own behavior? Can an enum extend a class?",
        junior: "No, all constants share the same code.",
        senior: "Yes to behavior: declare an abstract function and give each constant its own body, or implement an interface. No to extending a class: every enum already extends Enum, and a class can extend only one class. Kotlin says \"Enum classes cannot extend classes.\"",
        code: `enum class DeliverySpeed {
    STANDARD {
        override fun deliveryCharge(orderTotal: Int) = if (orderTotal >= 500) 0 else 30
    },
    EXPRESS {
        override fun deliveryCharge(orderTotal: Int) = 60
    };

    abstract fun deliveryCharge(orderTotal: Int): Int
}`,
        trap: "Many notes say constants can't have behavior. Knowing they can, and why extending a class is the real limit, shows you've used enums beyond constants.",
      },
      {
        question: "Why is entries preferred over values()?",
        junior: "entries is the newer API.",
        senior: "values() returns a new array on every call, because an array can be changed by whoever gets it, so values() === values() is false. entries, stable since Kotlin 1.9.0, returns a read-only List created once. For generic code with a reified T, use enumEntries<T>().",
        trap: "That you know the cost behind the API change, not only that the IDE suggests it.",
      },
      {
        question: "What goes wrong with this code after a few app updates?",
        senior: "Two things. The saved ordinal is a position: add CONFIRMED after PLACED, and a saved 1 now reads as CONFIRMED instead of PREPARING, with no crash. And valueOf() throws for any name it doesn't know, so a renamed constant or a new status from the server crashes older app versions. Save a fixed code you never change, and read it back with a fromCode() that returns null for unknown codes.",
        code: `prefs.edit { putInt("last_status", status.ordinal) }
val saved = OrderStatus.entries[prefs.getInt("last_status", 0)]

val fromServer = OrderStatus.valueOf(json.getString("status"))`,
        trap: "The real Android bug: saved data lives longer than the enum's current order and names.",
      },
      {
        question: "Why should a when over an enum have no else branch?",
        junior: "It's not needed because the compiler knows all constants.",
        senior: "Without else, adding a constant breaks every when that doesn't handle it, so the compiler gives you a list of places to update. With else, the new constant silently falls into the default branch and nothing warns you. Since Kotlin 1.7 this check also applies to when statements, not only expressions.",
        code: `fun label(status: OrderStatus): String = when (status) {
    OrderStatus.PLACED -> "Order placed"
    OrderStatus.PREPARING -> "Being prepared"
    OrderStatus.OUT_FOR_DELIVERY -> "On the way"
    OrderStatus.DELIVERED -> "Delivered"
}`,
        trap: "Seeing else as a hidden bug, not a convenience.",
      },
    ],
  },
  {
    kind: "ladder",
    id: "value-class-ladder",
    level: "Mid",
    topic: "value-classes",
    page: {
      slug: "kotlin-value-class",
      title: "Kotlin value class interview questions",
      description: "Kotlin value class interview questions: why not a typealias, when a value class is boxed, why function names change in bytecode, and inline class vs value class.",
      intro: "One opener and four harder follow-ups. Each step builds on the last, the way a real interviewer digs.",
      sayIt: "A value class wraps exactly one value and gives it its own type, like Email instead of String, so the compiler catches mix-ups. On the JVM it needs @JvmInline, and at runtime Kotlin passes the plain value, so usually no object is created. It is boxed when it is used as another type: Any, a generic T, an interface, an item in a collection, or a non-inline lambda. A nullable value class is boxed only when it wraps a primitive like Int. Functions that take one get a hash added to their name, so Java can't call them without @JvmName or @JvmExposeBoxed.",
    },
    steps: [
      {
        question: "What is a value class, and why use one instead of a plain String?",
        junior: "It's a lightweight wrapper class that is faster than a normal class.",
        senior: "It wraps exactly one val and gives it a new type, like Email or PhoneNumber, so you can't pass a phone number where an email is expected. On the JVM it needs @JvmInline. At runtime Kotlin passes the plain String, so in most places there is no extra object. An init block can also check the value once, when it's created.",
        code: `@JvmInline
value class Email(val value: String) {
    init { require("@" in value) { "Not an email: $value" } }
}

@JvmInline
value class PhoneNumber(val value: String)

fun sendOtp(email: Email, phone: PhoneNumber) { /* ... */ }`,
        trap: "Type safety is the main reason. Speed is only the reason it costs nothing.",
      },
      {
        question: "Why not just use typealias Email = String?",
        junior: "A typealias does the same thing.",
        senior: "A typealias is only a second name. Email and String are the same type to the compiler, so a String, or a phone number, still fits where an Email is expected and the swap still compiles. A value class is a different type, so the swap fails with \"Argument type mismatch\".",
        trap: "Knowing that typealias gives readability but no safety.",
      },
      {
        question: "When you call these functions, which ones create an Age object?",
        senior: "Only b and c. In a, the parameter is a plain int. In b, Age? wraps an Int, and an int can't be null, so Kotlin boxes it into an Age object. In c, a List can only hold objects, so every item is boxed. The rule: a value class is boxed when it is used as another type, like Any, a generic T, an interface, a collection item or a non-inline lambda. An Email? that wraps a String is not boxed, because a String can already be null.",
        code: `@JvmInline
value class Age(val value: Int)

fun a(age: Age) {}
fun b(age: Age?) {}
fun c(ages: List<Age>) {}`,
        trap: "Most people say nullable always boxes. It depends on what the value class wraps.",
      },
      {
        question: "Why does sendOtp show up as sendOtp-JkvqDOU in the bytecode? Can Java call it?",
        junior: "That's the compiler's internal name, Java can call it normally.",
        senior: "That is name mangling. The parameters compile to String, so without the hash, sendOtp(Email, PhoneNumber) would clash with any sendOtp(String, String). The dash also stops Java from calling it with a raw String. To call it from Java, add @JvmName to keep a normal name, or use @JvmExposeBoxed, added in Kotlin 2.2 and still experimental, which generates Java-friendly versions that take the boxed class.",
        code: `public static final void sendOtp-JkvqDOU(String email, String phone)`,
        codeLang: "java",
        trap: "Library authors who ship value classes in a public API need this answer.",
      },
      {
        question: "What is the difference between an inline class and a value class?",
        junior: "Value classes are a new kind of class that replaced inline classes.",
        senior: "They are the same feature. Kotlin 1.3 added it as inline class, in Alpha. The name confused people, because these classes are sometimes boxed, unlike inline functions, which are always inlined. Kotlin 1.5 made it stable as value class with @JvmInline. The annotation leaves room for a future JVM with built-in value types (Project Valhalla). The inline modifier still compiles, with a deprecation warning.",
        trap: "Knowing why it was renamed shows you understand boxing, not just the syntax.",
      },
    ],
  },
  {
    kind: "ladder",
    id: "object-ladder",
    level: "Mid",
    topic: "objects",
    page: {
      slug: "kotlin-object",
      title: "Kotlin object interview questions",
      description: "Kotlin object interview questions: object vs class, what the compiler generates, when an object is created, object expressions and data objects.",
      intro: "One opener and four harder follow-ups. Each step builds on the last, the way a real interviewer digs.",
      sayIt: "An object declaration is a class with exactly one instance. It has no constructor, and Kotlin creates it the first time you use it. On the JVM it becomes a final class with a private constructor and a static INSTANCE field, created in a static block, so creation is thread-safe. Its mutable state is not. On Android it lives as long as the process, so it is reset after process death and can leak an Activity it holds. An object expression, object : Listener { }, is an anonymous class that creates a new instance each time it runs. A data object is an object whose toString prints its name, which is why it fits sealed state like LoggedOut.",
    },
    steps: [
      {
        question: "What is an object in Kotlin, and how is it different from a class?",
        junior: "An object is an instance of a class.",
        senior: "In Kotlin, the object keyword declares a class and its only instance in one step. A class can have many instances, one per constructor call. An object has exactly one, has no constructor, and you reach it by its name. Kotlin creates it the first time you use it.",
        code: `object Session {
    var email: String? = null
    fun isLoggedIn(): Boolean = email != null
}

Session.email = "hello@imayankkumar.com"`,
        trap: "Saying \"an instance of a class\". The question is about the object keyword.",
      },
      {
        question: "What does the compiler turn object Session into?",
        junior: "A class with static methods.",
        senior: "A final class with a private constructor and a public static final INSTANCE field. The instance is created in the class's static block, which also runs your property initializers and init block in the order you wrote them. Session.isLoggedIn() compiles to Session.INSTANCE.isLoggedIn(), so the functions are instance methods, not static ones. Add @JvmStatic if Java callers need static methods.",
        code: `public final class Session {
    public static final Session INSTANCE = new Session();
    private Session() { }
    static { /* properties and init, in order */ }
}`,
        codeLang: "java",
        trap: "The functions are not static. That's why an object can implement an interface and be passed as a value.",
      },
      {
        question: "Is an object thread-safe?",
        junior: "Yes, objects are thread-safe.",
        senior: "Only its creation. The JVM runs a class's static block once, and other threads wait for it, so you never get two instances. But a var inside the object is a normal shared variable. Two threads changing Session.email at the same time can still race. Use a StateFlow, an atomic type or a lock.",
        trap: "Mixing up thread-safe creation with thread-safe state.",
      },
      {
        question: "This code adds a listener and later removes it. Why does the listener keep running?",
        senior: "Each object expression creates a new instance of an anonymous class. The object passed to removeLoginListener is a different object from the one that was added, so nothing matches and nothing is removed. Keep one reference in a val and pass the same instance to both calls.",
        code: `loginButton.addLoginListener(object : LoginListener { /* ... */ })
// later
loginButton.removeLoginListener(object : LoginListener { /* ... */ })`,
        trap: "Thinking object : is a singleton because it uses the object keyword.",
      },
      {
        question: "Why use data object LoggedOut instead of object LoggedOut in a sealed interface?",
        junior: "So it gets copy() and componentN() like a data class.",
        senior: "A plain object prints its class name and a hash, like AuthState$LoggedOut@3fee733d. A data object prints LoggedOut, which matches the data classes next to it in logs. It also gets an equals that checks the type and a fixed hashCode, so == works even if reflection or serialization creates a second instance. It has no copy() or componentN(), and you can't override equals or hashCode. Data objects are stable since Kotlin 1.9.0.",
        code: `sealed interface AuthState {
    data object LoggedOut : AuthState
    data class LoggedIn(val email: String) : AuthState
}`,
        trap: "Data objects don't get copy() or componentN(). There's only one instance and no data to copy.",
      },
    ],
  },
  {
    kind: "ladder",
    id: "companion-object-ladder",
    level: "Mid",
    topic: "companion-objects",
    page: {
      slug: "kotlin-companion-object",
      title: "Kotlin companion object interview questions",
      description: "Kotlin companion object interview questions: companion vs static, what the compiler generates, when it is created, @JvmStatic, const val and @JvmField.",
      intro: "One opener and four harder follow-ups. Each step builds on the last, the way a real interviewer digs.",
      sayIt: "A companion object is an object declared inside a class with the companion keyword. You call its members with the class name, and it can use the class's private constructor, which makes it the usual place for factory functions and constants. It is not static: on the JVM it is a nested class Companion whose one instance sits in a static field of the outer class, and its functions are instance methods. That is why it can implement an interface and be passed as a value, like Job in coroutineContext[Job]. It is created in the outer class's static block, on first real use of the class, so creation is thread-safe. A const val is inlined, so reading it does not create the companion. For Java callers, @JvmStatic adds a static method, const val and @JvmField give static fields.",
    },
    steps: [
      {
        question: "What is a companion object in Kotlin?",
        junior: "It's how you write static in Kotlin.",
        senior: "An object declared inside a class with the companion keyword. Its members belong to the class, not to an instance, so you call them with the class name: Otp.parse(\"482913\"). A class can have only one. Its default name is Companion. Because it sits inside the class, it can call a private constructor, so it's the usual home for factory functions and constants.",
        code: `class Otp private constructor(val code: String) {
    companion object {
        const val LENGTH = 6
        fun parse(text: String): Otp? =
            if (text.length == LENGTH && text.all { it.isDigit() }) Otp(text) else null
    }
}`,
        trap: "Calling it \"static\". It looks static from Kotlin, but it is a real object.",
      },
      {
        question: "What does the compiler turn the companion object into?",
        junior: "Static methods on the class.",
        senior: "A nested class Otp.Companion with a private constructor. Its one instance is stored in a public static final field Companion on Otp, created in Otp's static block. parse() is an instance method of Companion, and Otp.parse() in Kotlin compiles to Otp.Companion.parse(). Properties are stored as static fields on Otp itself: a const val becomes a public constant, a plain val a private field with a getter on Companion.",
        code: `public final class Otp {
    public static final Otp.Companion Companion = new Otp.Companion(null);
    public static final int LENGTH = 6;

    public static final class Companion {
        private Companion() { }
        public final Otp parse(String text) { /* ... */ }
    }
}`,
        codeLang: "java",
        trap: "Thinking the functions become static. They are instance methods unless you add @JvmStatic.",
      },
      {
        question: "What can a companion object do that Java static can't?",
        junior: "Nothing, it's the same thing.",
        senior: "It's a real object, so it can implement an interface, and the class name can be passed as a value of that interface type. kotlinx.coroutines uses this: Job's companion object Key implements CoroutineContext.Key<Job>, so coroutineContext[Job] works. You can also add extension functions to it, like fun Otp.Companion.fromSms(sms: String), if the class declares a companion.",
        code: `interface Parser<T> { fun parse(text: String): T? }

class Otp private constructor(val code: String) {
    companion object : Parser<Otp> {
        override fun parse(text: String): Otp? = /* ... */ null
    }
}

fun <T> readField(text: String, parser: Parser<T>) = parser.parse(text)
readField("482913", Otp)   // Otp means Otp.Companion`,
        trap: "Forgetting that a companion extension needs the class to declare a companion, even an empty one.",
      },
      {
        question: "When is the companion object created? Does reading Otp.LENGTH create it?",
        senior: "It's created in the outer class's static block, so the JVM creates it once, on the first real use of Otp, like calling Otp.parse() or creating an Otp. Creation is thread-safe. Reading a const val doesn't count: the compiler copies the value 6 into the caller, so Otp is never touched and the companion isn't created. A plain val would trigger it, because it's read through a getter.",
        trap: "Saying \"when you first access the companion\". It is tied to the outer class's initialization, and const reads skip it.",
      },
      {
        question: "How do Java callers see these members, and what do @JvmStatic, const val and @JvmField change?",
        junior: "Java calls them like normal static members.",
        senior: "Without annotations, Java must write Otp.Companion.parse() and Otp.Companion.getMAX_TRIES(). @JvmStatic adds a real static method Otp.parse() that calls the companion, and keeps the instance method, so the interface still works. const val, only for primitives and String, gives a public static constant Otp.LENGTH. @JvmField gives a public static field without a getter, for other types. Kotlin callers still go through Companion even with @JvmStatic, so it changes nothing for Kotlin.",
        code: `// Java
Otp.Companion.parse("482913"); // plain fun
Otp.parse("482913");           // @JvmStatic fun
int n = Otp.LENGTH;            // const val`,
        codeLang: "java",
        trap: "Thinking @JvmStatic makes Kotlin calls faster or removes the companion instance.",
      },
    ],
  },
  {
    kind: "ladder",
    id: "val-vs-var-ladder",
    level: "Junior",
    topic: "val-vs-var",
    page: {
      slug: "kotlin-val-vs-var",
      title: "Kotlin val vs var interview questions",
      description: "Kotlin val vs var interview questions: read-only vs immutable, custom getters, overriding val with var, const val, and the StateFlow in-place mutation bug.",
      intro: "One opener and four harder follow-ups. Each step builds on the last, the way a real interviewer digs.",
      sayIt: "var can be assigned again, val is assigned once. But val is read-only, not immutable: it locks the reference, not the object, so a val MutableList can still grow. For a property, val only means there is no setter: a custom getter can return a new value on every read, and a subclass can override an open val with a var. On the JVM a val property is a private final field with a getter, a var adds a setter. const val is different: it's a compile-time constant, only for primitives and String, at the top level or in an object or companion object, and the compiler copies its value into callers. On Android, mutating a list inside StateFlow state doesn't emit, because StateFlow compares with equals and the object is equal to itself. Use a read-only List and copy() instead.",
    },
    steps: [
      {
        question: "What is the difference between val and var?",
        junior: "val is a constant and var is a variable.",
        senior: "A var can be assigned a new value later. A val is assigned exactly once, though not always on the same line: you can declare it and assign it later if every code path assigns it once. In a class, a val property compiles to a private final field with only a getter, a var to a field with a getter and a setter.",
        code: `var query = "kotlin"
query = "compose"   // fine

val email = "hello@imayankkumar.com"
email = "hi@imayankkumar.com" // 'val' cannot be reassigned.`,
        trap: "Calling val a constant. That's const val, which is a different thing.",
      },
      {
        question: "Is a val immutable?",
        junior: "Yes, a val can never change.",
        senior: "No, it's read-only. val locks the reference, not the object. A val that holds a MutableList can still add items. Even a read-only List can change if someone else holds it as a MutableList. For real immutability, use immutable types, make copies, or kotlinx.collections.immutable.",
        code: `val recent = mutableListOf("kotlin")
recent.add("compose")      // fine: the list changes
recent = mutableListOf()   // error: the name can't change`,
        trap: "Thinking a read-only List is immutable. It's a view with no add(), not a guarantee.",
      },
      {
        question: "Can reading the same val property twice give two different values?",
        senior: "Yes. A val property can have a custom getter that runs on every read, like val isExpired get() = System.currentTimeMillis() > expiresAtMillis. And a subclass can override an open val with a var (not the other way round). So val on a property only promises that callers can't set it.",
        code: `class Session(private val expiresAtMillis: Long) {
    val isExpired: Boolean
        get() = System.currentTimeMillis() > expiresAtMillis
}`,
        trap: "Assuming val means \"same value forever\". It means \"no setter\".",
      },
      {
        question: "What is const val, and how is it different from val?",
        junior: "It's the same as val, just more constant.",
        senior: "A val gets its value when the code runs. A const val is known when the code compiles. It's only allowed at the top level, in an object or in a companion object, only for primitive types and String, and the initializer must be a constant. The compiler copies the value into every caller, so MAX_RECENT + 1 compiles to the number 11.",
        code: `const val MAX_RECENT = 10                     // fine
val startedAt = System.currentTimeMillis()    // fine, runtime
const val builtAt = System.currentTimeMillis()
// Const 'val' initializer must be a constant value.`,
        trap: "Changing a const val in a library and expecting old callers to see the new value without recompiling.",
      },
      {
        question: "Your StateFlow holds a data class with val recent: MutableList<String>. You call recent.add(query) and the screen doesn't update. Why, and how do you fix it?",
        senior: "add() changes the object in place, so nothing new is set on the flow. Even setting the same object again doesn't help, because StateFlow compares values with equals and the object is equal to itself. Fix: make the field a read-only List, and on each change create a new state with copy(recent = recent + query) inside update {}. The flow sees a different value and emits, and no one can change the list behind your back.",
        code: `data class SearchState(val recent: List<String> = emptyList())

fun onSearch(query: String) {
    _state.update { it.copy(recent = it.recent + query) }
}`,
        trap: "Fixing it with _state.value = _state.value. Same object, equals is true, no emission.",
      },
    ],
  },
  {
    kind: "ladder",
    id: "backing-properties-ladder",
    level: "Junior",
    topic: "backing-properties",
    page: {
      slug: "kotlin-backing-field-vs-backing-property",
      title: "Kotlin backing field vs backing property interview questions",
      description: "Kotlin backing field vs backing property interview questions: the field keyword, the StackOverflowError setter bug, the _uiState pattern, asStateFlow(), and Kotlin 2.4 explicit backing fields.",
      intro: "One opener and four harder follow-ups. Each step builds on the last, the way a real interviewer digs.",
      sayIt: "A backing field is the storage Kotlin creates for a property. It exists when the property uses a default getter or setter, or when a custom one uses field, and field is only visible inside that property's getter and setter. A computed property like val isMuted get() = volume == 0 has no backing field. Inside a setter you write field = value, because volume = value calls the setter again and ends in StackOverflowError. A backing property is a second, private property you write yourself, like _uiState: MutableStateFlow, when the stored type should differ from the public one, uiState: StateFlow. Use asStateFlow() so callers can't cast it back. Since Kotlin 2.4, an explicit backing field does the same in one val: val uiState: StateFlow<UiState> field = MutableStateFlow(UiState()). It only works for final vals with no custom getter, and the getter returns the field itself, so it doesn't block a cast like asStateFlow() does.",
    },
    steps: [
      {
        question: "What is a backing field in Kotlin?",
        junior: "It's a variable called field that every property has.",
        senior: "It's the storage the compiler creates for a property when it needs to store a value: when the property uses the default getter or setter, or when a custom getter or setter uses the field keyword. field is only visible inside that property's getter and setter. A property that only computes its value, like val isMuted get() = volume == 0, has no backing field, and can't have an initializer.",
        code: `var volume: Int = 50
    set(value) {
        field = value.coerceIn(0, 100)
    }

val isMuted: Boolean
    get() = volume == 0   // no backing field`,
        trap: "Saying every property has a backing field. Computed properties don't.",
      },
      {
        question: "This setter crashes the first time it runs. Why?",
        senior: "Inside the setter, volume = ... doesn't write the value. It calls the setter again, which calls it again, until the stack runs out with StackOverflowError. Writing to field skips the setter and stores the value directly. The same happens with get() = volume in a getter.",
        code: `var volume: Int = 50
    set(value) {
        volume = value.coerceIn(0, 100)   // calls itself
    }`,
        trap: "Thinking the property name inside its own accessor means the stored value.",
      },
      {
        question: "What is a backing property, and why do ViewModels use _uiState?",
        junior: "It's a private copy of the property, named with an underscore.",
        senior: "It's a second, private property you write yourself to hold the real value when the public type should be different. A backing field always has the property's type, so it can't do this. The ViewModel keeps private val _uiState = MutableStateFlow(UiState()) so only it can change the state, and exposes val uiState: StateFlow<UiState> = _uiState.asStateFlow() so the screen can only read. The underscore is just the naming convention.",
        code: `private val _uiState = MutableStateFlow(UiState())
val uiState: StateFlow<UiState> = _uiState.asStateFlow()`,
        trap: "Calling _uiState a copy. It's the same state; uiState is a read-only view of it.",
      },
      {
        question: "Why asStateFlow() and not just val uiState: StateFlow<UiState> = _uiState?",
        senior: "With = _uiState, the public property is the same MutableStateFlow object. The type says StateFlow, but a caller can cast it back to MutableStateFlow and set values. asStateFlow() returns a read-only wrapper (ReadonlyStateFlow), so the same cast throws ClassCastException. The cost is one small extra object and one extra field.",
        code: `(viewModel.uiState as MutableStateFlow).value = UiState()
// = _uiState            -> changes the state
// = _uiState.asStateFlow() -> ClassCastException`,
        trap: "Believing the declared type alone protects the state at runtime.",
      },
      {
        question: "What are explicit backing fields in Kotlin 2.4, and would you replace _uiState with them?",
        senior: "Kotlin 2.4.0 made them Stable. You give the property a public type and its field a more specific type: val uiState: StateFlow<UiState> field = MutableStateFlow(UiState()). Inside the class, the compiler smart casts uiState to MutableStateFlow, so update {} works. Outside, callers see StateFlow. Rules: val only, final, no custom getter, field type a subtype of the property type, field always private. I'd use it in new code on Kotlin 2.4+, but the getter returns the field itself, so it doesn't block the cast the way asStateFlow() does. If that matters, keep the backing property.",
        code: `val uiState: StateFlow<UiState>
    field = MutableStateFlow(UiState())

fun onSearch(query: String) {
    uiState.update { it.copy(query = query) }   // smart cast
}`,
        trap: "Trying it on a var or with a custom getter. The compiler rejects both.",
      },
    ],
  },
  {
    id: "any-unit-nothing-ladder",
    kind: "ladder",
    topic: "any-unit-nothing",
    level: "Mid",
    page: {
      slug: "kotlin-any-unit-nothing",
      title: "Kotlin Any, Unit and Nothing interview questions, with follow-ups",
      description: "Interview questions on Kotlin's Any, Unit and Nothing: Unit vs void, why a throwing helper should return Nothing, and why UiState<Nothing> works, with junior and senior answers.",
      intro: "The opener sounds like a definitions question, and most people answer it with \"Any is Object, Unit is void\". The follow-ups check if you know why Unit is a real type, how Nothing helps the compiler, and why a loading state can be UiState<Nothing>.",
      sayIt: "Any is the parent of every non-null type, and Any? is the top of the whole type system. Unit is a real type with one value, Unit. A function that returns it finishes but has no useful result, and because it's a real type it works in generics like () -> Unit or Result<Unit>. On the JVM it still compiles to void. Nothing has no values. It's the type of throw, error() and TODO(), and it sits under every other type. That's why ?: throw compiles, why a helper that always throws should return Nothing so smart casts keep working, and why a Loading object can be UiState<Nothing> when T is declared out.",
    },
    steps: [
      {
        question: "What are Any, Unit and Nothing in Kotlin?",
        junior: "Any is like Object, Unit is like void, and Nothing means there is no value.",
        senior: "They are the top, a normal type, and the bottom of Kotlin's types. Any is the parent of every non-null type, and Any? is above everything, null included. Unit is a type with exactly one value, used when a function has no useful result. Nothing has no values at all, so code of type Nothing never finishes normally.",
        code: `val anything: Any? = null              // Any? accepts every value, even null
val done: Unit = clearCart()           // a real value: kotlin.Unit
val never: Nothing = error("stop")     // never gets a value: it throws`,
        trap: "\"Like Object, like void\" is a fine start but it's where the follow-ups begin. They want to hear that Unit is a real value and that Nothing is the bottom type, not just \"no value\".",
      },
      {
        question: "How is Unit different from Java's void?",
        junior: "Unit is Kotlin's name for void.",
        senior: "void means there is no value at all, so Java can't use it as a type argument. Unit is a real type with one value, so it works in generics: () -> Unit, Result<Unit>, MutableSharedFlow<Unit>. It costs nothing for normal functions, because a Unit-returning function compiles to a void method on the JVM.",
        code: `fun clearCart() { cartItems.clear() }   // JVM: public void clearCart()

val onClick: () -> Unit = { clearCart() }
suspend fun cancelOrder(id: String): Result<Unit> =
    runCatching { api.cancel(id) }
val orderPlaced = MutableSharedFlow<Unit>()  // an event with no data`,
        trap: "They're checking if you can name a place where void fails and Unit works. Java needs Callable<Void> and return null for the same thing.",
      },
      {
        question: "A helper always throws, but after calling it the compiler still says the value can be null. Why?",
        junior: "Add !! after the call.",
        senior: "The helper returns Unit, so the compiler thinks code can continue after it with the value still null. Declare the return type as Nothing. Then the compiler knows the call never comes back, and it smart casts the value to non-null on the next line. throw, error() and TODO() all have type Nothing for the same reason.",
        code: `fun stopOrder(id: String): Nothing =
    throw IllegalStateException("Order $id not loaded")

fun orderTotal(id: String): Int {
    val order = findOrder(id)              // Order?
    if (order == null) stopOrder(id)
    return order.total                     // smart cast to Order: compiles
}`,
        trap: "!! is the answer they're hoping you won't give. This step checks if you know that the return type of a function changes how the compiler reads the code after the call.",
      },
      {
        question: "Why can a Loading object be UiState<Nothing> and still be used as UiState<Order>?",
        junior: "Because Loading has no data.",
        senior: "Nothing is a subtype of every type, so it's a subtype of Order. With T declared out, UiState is covariant, which makes UiState<Nothing> a subtype of UiState<Order>. So one Loading object works for every T. Without out, the assignment fails with a type mismatch.",
        code: `sealed interface UiState<out T> {
    data object Loading : UiState<Nothing>
    data class Ready<T>(val data: T) : UiState<T>
    data class Failed(val message: String) : UiState<Nothing>
}

val state: UiState<Order> = UiState.Loading   // compiles only because of out`,
        trap: "This is the senior step. They want both halves: Nothing is the bottom type, and out (covariance) is what lets UiState<Nothing> fit into UiState<Order>.",
      },
    ],
  },
  {
    id: "inline-reified-ladder",
    kind: "ladder",
    topic: "inline-and-reified",
    level: "Senior",
    steps: [
      {
        question: "What does inline do?",
        junior: "It makes the function faster.",
        senior: "The compiler copies the function body and its lambda arguments into each call site. That removes the lambda object and the call, which matters for small higher-order functions called often.",
      },
      {
        question: "Why can you return from the outer function inside forEach { }?",
        junior: "Because forEach allows it.",
        senior: "forEach is inline, so the lambda body is pasted into your function and return exits your function. That is a non-local return. With a non-inline function you'd need return@forEach.",
      },
      {
        question: "What does reified do, and why does it need inline?",
        junior: "It lets you use T as a real type.",
        senior: "Generic types are erased at runtime, so T is unknown inside a normal function. Because an inline function is copied into each call site, the compiler can put the real type there, which allows is T and T::class.",
      },
      {
        question: "When should you not mark a function inline?",
        junior: "When it is big.",
        senior: "When it takes no lambda, when the body is large, or when it's called from many places: every call site gets a copy and the bytecode grows. noinline and crossinline handle lambdas that are stored or called from another context.",
      },
    ],
  },
  {
    id: "sequences-ladder",
    kind: "ladder",
    topic: "collections-vs-sequences",
    level: "Mid",
    steps: [
      {
        question: "What is the difference between a List chain and a Sequence chain?",
        junior: "Sequences are lazy.",
        senior: "A List chain runs each step over the whole list and builds a new list each time. A Sequence passes each element through all the steps before the next element, and only when a terminal operation like toList or first runs.",
      },
      {
        question: "When is a Sequence slower?",
        junior: "It's always faster.",
        senior: "On small collections, or chains with one or two steps. The per-element overhead of the lazy machinery costs more than the temporary lists it saves. Sequences win with big inputs, many steps, or an early exit like first.",
      },
      {
        question: "You build a Sequence with map and filter but nothing prints. Why?",
        junior: "There's a bug in the lambda.",
        senior: "There's no terminal operation. Intermediate steps on a Sequence only describe the work. Nothing runs until something like toList, first or forEach asks for elements.",
      },
    ],
  },
  {
    id: "value-classes-ladder",
    kind: "ladder",
    topic: "value-classes",
    level: "Senior",
    steps: [
      {
        question: "What is a value class?",
        junior: "A class that wraps one value.",
        senior: "@JvmInline value class UserId(val value: String) gives a distinct type at compile time. At runtime it usually compiles down to the plain String, so you get type safety without an extra object.",
      },
      {
        question: "Why not just use a typealias?",
        junior: "They're the same.",
        senior: "A typealias is only another name: you can pass an OrderId where a UserId is expected. A value class is a separate type, so the compiler catches the mix-up.",
      },
      {
        question: "When does a value class get boxed?",
        junior: "Never.",
        senior: "When it's used as a generic type argument such as List<UserId>, through an interface it implements, or as a nullable type when it wraps a primitive like Int. Then the wrapper object is created, so the saving is lost.",
      },
    ],
  },
  {
    id: "sequence-order-output",
    kind: "output",
    topic: "collections-vs-sequences",
    level: "Mid",
    question: "What does this print?",
    code: `val result = listOf(1, 2, 3)
    .asSequence()
    .map { println("map $it"); it * 2 }
    .filter { println("filter $it"); it > 2 }
    .first()
println(result)`,
    output: `map 1
filter 2
map 2
filter 4
4`,
    why: "A Sequence sends one element through every step before the next. first() stops at the first match, so 3 is never mapped.",
  },
  {
    id: "data-class-body-output",
    kind: "output",
    topic: "data-classes",
    level: "Junior",
    question: "What does this print?",
    code: `data class User(val name: String) {
    var age = 0
}

val a = User("Asha").apply { age = 30 }
val b = User("Asha").apply { age = 40 }
println(a == b)
println(a)`,
    output: `true
User(name=Asha)`,
    why: "age is declared in the class body, not the primary constructor, so equals and toString ignore it.",
  },
]
