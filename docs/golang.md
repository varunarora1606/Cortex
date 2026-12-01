# Go (Golang)

Go is a statically typed, compiled programming language designed at Google by Robert Griesemer, Rob Pike, and Ken Thompson, and released as open source in 2009. It aims for simplicity, fast compilation, built-in concurrency, and easy deployment. Go compiles to a single static binary with no runtime dependencies, which makes it popular for backend services, command-line tools, and infrastructure software such as Docker and Kubernetes.

## Language basics

### Variables and types

Variables are declared with `var` or the short form `:=` inside functions. Go is statically typed with type inference.

```go
var count int = 10
name := "gopher"
const Pi = 3.14159
```

Basic types include `int`, `int8` through `int64`, `uint` variants, `float32`, `float64`, `bool`, `string`, `byte` (an alias for `uint8`), and `rune` (an alias for `int32`, one Unicode code point). Every type has a zero value: `0` for numbers, `false` for bool, `""` for strings, and `nil` for pointers, slices, maps, channels, functions, and interfaces. Because of zero values, variables are always initialized.

### Functions and multiple return values

Functions can return multiple values, which is how Go reports errors.

```go
func divide(a, b float64) (float64, error) {
    if b == 0 {
        return 0, errors.New("division by zero")
    }
    return a / b, nil
}
```

Functions are first-class values and can be closures that capture variables from the enclosing scope. Named return values and variadic parameters (`func sum(nums ...int)`) are also supported.

### Control flow

Go has `for` as its only loop keyword. It covers the classic three-part loop, a while-style loop, and an infinite loop, and `for range` iterates over slices, arrays, maps, strings, channels, and integers (since Go 1.22). `if` and `switch` can include an initialization statement. A `switch` does not fall through by default, and a `break` is not needed at the end of each case.

### Defer, panic, and recover

`defer` schedules a function call to run when the surrounding function returns. Deferred calls run in last-in, first-out order and are commonly used to close files and release locks.

```go
f, err := os.Open("data.txt")
if err != nil {
    return err
}
defer f.Close()
```

`panic` stops normal execution and unwinds the stack, running deferred functions. `recover`, called inside a deferred function, catches a panic and lets the program continue. Panics should be reserved for programmer errors and unrecoverable situations, not normal error handling.

## Data structures

### Arrays and slices

An array has a fixed length that is part of its type. A slice is a flexible view onto an underlying array and is what you use most of the time. A slice has a pointer, a length, and a capacity.

```go
nums := []int{1, 2, 3}
nums = append(nums, 4)
sub := nums[1:3] // shares the same underlying array
```

`append` may allocate a new, larger array when capacity is exceeded, which is why you must always use its return value. A common pitfall is that sub-slices share memory with the original, so modifying one can change the other. Use `copy` or `slices.Clone` when you need independence. Preallocating with `make([]int, 0, n)` avoids repeated growth.

### Maps

A map is a hash table from keys to values, created with `make(map[string]int)` or a literal. Reading a missing key returns the zero value, so use the two-value form to check existence:

```go
v, ok := m["key"]
```

Iteration order over a map is deliberately randomized. Maps are not safe for concurrent use: simultaneous reads and writes cause a fatal error, so protect them with a `sync.Mutex` or use `sync.Map`. Writing to a nil map panics.

### Structs and methods

A struct groups fields. Methods are functions with a receiver.

```go
type User struct {
    Name string
    Age  int
}

func (u *User) Birthday() { u.Age++ }
func (u User) Greeting() string { return "Hi, " + u.Name }
```

A pointer receiver can modify the struct and avoids copying large values; a value receiver works on a copy. Go has no inheritance. Instead it uses composition through struct embedding, where an embedded type's fields and methods are promoted to the outer type.

## Interfaces

### Implicit implementation

An interface is a set of method signatures. A type satisfies an interface simply by having the methods; there is no `implements` keyword.

```go
type Reader interface {
    Read(p []byte) (n int, err error)
}
```

This keeps packages decoupled: a consumer defines the small interface it needs, and any type with matching methods works. The Go proverb is to accept interfaces and return concrete types. The empty interface `any` (alias for `interface{}`) holds any value, and type assertions or type switches recover the concrete type.

### The nil interface gotcha

An interface value holds a type and a value. An interface is only equal to `nil` when both are nil. If you return a nil pointer of a concrete type as an interface (for example a nil `*MyError` as `error`), the interface is not nil, and `err != nil` will be true. Return a literal `nil` for the no-error case.

## Error handling

Go uses explicit error values instead of exceptions. The built-in `error` interface has a single `Error() string` method. The standard idiom is to check the error right after the call.

```go
result, err := divide(1, 0)
if err != nil {
    return fmt.Errorf("compute failed: %w", err)
}
```

The `%w` verb wraps an error, preserving the chain. `errors.Is(err, target)` checks whether any error in the chain matches a sentinel value, and `errors.As(err, &target)` finds an error of a specific type. Define sentinel errors with `errors.New` and custom error types by implementing `Error()`. Do not ignore errors by assigning them to `_` without a good reason.

## Concurrency

### Goroutines

A goroutine is a lightweight function running concurrently, started with the `go` keyword. Goroutines start with a small stack, around 2 KB that grows as needed, so a program can run hundreds of thousands of them. The Go runtime scheduler multiplexes goroutines onto OS threads using an M:N model (the G, M, P scheduler). The program exits when `main` returns, even if other goroutines are still running.

```go
go func() {
    fmt.Println("running concurrently")
}()
```

### Channels

Channels are typed conduits for sending values between goroutines. The Go mantra is: do not communicate by sharing memory; share memory by communicating.

```go
ch := make(chan int)      // unbuffered
buf := make(chan int, 10) // buffered, capacity 10

go func() { ch <- 42 }()
v := <-ch
```

An unbuffered channel blocks the sender until a receiver is ready, which synchronizes the two goroutines. A buffered channel blocks the sender only when it is full. The sender should close a channel with `close(ch)` to signal no more values; receiving from a closed channel returns the zero value immediately, and `for v := range ch` ends when the channel is closed. Sending on a closed channel panics, and receiving from a nil channel blocks forever.

### The select statement

`select` waits on several channel operations and runs the first one that is ready. A `default` case makes it non-blocking, and combining it with `time.After` gives a timeout.

```go
select {
case msg := <-ch:
    fmt.Println(msg)
case <-time.After(2 * time.Second):
    fmt.Println("timeout")
}
```

### The sync package

When shared state is simpler than channels, the `sync` package provides primitives:

- `sync.Mutex` and `sync.RWMutex` protect critical sections. RWMutex allows many readers or one writer.
- `sync.WaitGroup` waits for a set of goroutines to finish using Add, Done, and Wait.
- `sync.Once` runs an initialization exactly once.
- `sync.Pool` reuses temporary objects to reduce allocations.
- `sync/atomic` offers lock-free operations on integers and pointers.

### Context

The `context` package carries deadlines, cancellation signals, and request-scoped values across API boundaries and goroutines. Create one with `context.WithCancel`, `context.WithTimeout`, or `context.WithDeadline`, pass it as the first parameter named `ctx`, and check `ctx.Done()` in long-running work. Always call the returned cancel function, usually with `defer cancel()`, to release resources. Do not store contexts inside structs.

### Common concurrency pitfalls

A data race happens when two goroutines access the same variable concurrently and at least one writes. The race detector finds these: run `go test -race` or `go run -race`. A goroutine leak happens when a goroutine blocks forever, for example waiting on a channel nobody sends to, so every goroutine needs a clear way to exit. Deadlocks occur when all goroutines are blocked; the runtime reports "all goroutines are asleep" in simple cases. Before Go 1.22, loop variables were shared across iterations, so closures started in a loop often captured the same variable. From Go 1.22 each iteration gets its own copy.

## Generics

Go 1.18 added generics through type parameters. A type constraint limits which types are allowed.

```go
type Number interface {
    ~int | ~int64 | ~float64
}

func Sum[T Number](values []T) T {
    var total T
    for _, v := range values {
        total += v
    }
    return total
}
```

The built-in `comparable` constraint allows `==` and `!=`. The standard library gained generic helpers in the `slices` and `maps` packages. Generics are best for data structures and utility functions; plain interfaces are still preferred when behavior, not type, varies.

## Packages, modules, and tooling

### Modules

A module is a collection of packages defined by a `go.mod` file at its root, which records the module path and dependency versions. `go mod init`, `go mod tidy`, and `go get` manage it, and `go.sum` stores checksums for reproducible builds. Names starting with an uppercase letter are exported from a package; lowercase names are private to it. An `internal` directory restricts imports to the parent module.

### Common commands

- `go run .` compiles and runs a program
- `go build` produces a binary
- `go test ./...` runs tests in all packages
- `go vet` reports suspicious constructs
- `gofmt` or `go fmt` formats code in the one standard style
- `go doc` shows documentation

Cross-compiling is a matter of environment variables, for example `GOOS=linux GOARCH=amd64 go build`.

## Testing

Tests live in files ending with `_test.go` and are functions named `TestXxx(t *testing.T)`. The idiomatic style is the table-driven test:

```go
func TestDivide(t *testing.T) {
    tests := []struct {
        name    string
        a, b    float64
        want    float64
        wantErr bool
    }{
        {"normal", 6, 3, 2, false},
        {"by zero", 1, 0, 0, true},
    }
    for _, tc := range tests {
        t.Run(tc.name, func(t *testing.T) {
            got, err := divide(tc.a, tc.b)
            if (err != nil) != tc.wantErr || got != tc.want {
                t.Errorf("got %v, err %v", got, err)
            }
        })
    }
}
```

Benchmarks are `BenchmarkXxx(b *testing.B)` run with `go test -bench .`, and fuzz tests use `FuzzXxx`. The `net/http/httptest` package helps test HTTP handlers without a real network.

## Memory and performance

### Garbage collection

Go uses a concurrent, tri-color, mark-and-sweep garbage collector designed for low pause times. It runs alongside the program rather than stopping it for long. The `GOGC` environment variable (default 100) controls how much the heap may grow before a collection, and `GOMEMLIMIT` sets a soft memory ceiling. Reducing allocations is the most effective way to reduce GC cost.

### Stack versus heap and escape analysis

The compiler decides whether a variable lives on the stack or the heap using escape analysis. A value that is returned by pointer or captured by a goroutine usually escapes to the heap. Stack allocation is cheaper and needs no garbage collection. Inspect decisions with `go build -gcflags="-m"`.

### Profiling

The `pprof` tooling profiles CPU, memory, goroutines, and blocking. Import `net/http/pprof` to expose profiles on a running service, then analyze with `go tool pprof`. `go tool trace` shows scheduler and goroutine activity over time. Profile before optimizing; guesses about bottlenecks are often wrong.

## The standard library

Go's standard library is large enough to build real services without frameworks. Notable packages include `net/http` (HTTP client and server, including a production-ready server), `encoding/json`, `database/sql` (a driver-based interface for SQL databases), `io` and `bufio`, `os`, `time`, `log/slog` (structured logging, added in Go 1.21), `flag`, and `html/template`. Since Go 1.22 the standard `http.ServeMux` supports method and path-parameter patterns such as `GET /users/{id}`.

## Idioms and proverbs

- Clear is better than clever.
- A little copying is better than a little dependency.
- The bigger the interface, the weaker the abstraction.
- Make the zero value useful.
- Don't just check errors, handle them gracefully.
- Errors are values.
- Don't communicate by sharing memory; share memory by communicating.
