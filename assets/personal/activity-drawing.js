/******/ var __webpack_modules__ = ({

/***/ 696:
/***/ ((module, __unused_webpack_exports, __webpack_require__) => {



if (true) {
  /* unused reexport */ __webpack_require__(745);
} else {}


/***/ }),

/***/ 745:
/***/ ((__unused_webpack_module, exports) => {

var __webpack_unused_export__;
/**
 * @license React
 * react.production.js
 *
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */


var REACT_ELEMENT_TYPE = Symbol.for("react.transitional.element"),
  REACT_PORTAL_TYPE = Symbol.for("react.portal"),
  REACT_FRAGMENT_TYPE = Symbol.for("react.fragment"),
  REACT_STRICT_MODE_TYPE = Symbol.for("react.strict_mode"),
  REACT_PROFILER_TYPE = Symbol.for("react.profiler"),
  REACT_CONSUMER_TYPE = Symbol.for("react.consumer"),
  REACT_CONTEXT_TYPE = Symbol.for("react.context"),
  REACT_FORWARD_REF_TYPE = Symbol.for("react.forward_ref"),
  REACT_SUSPENSE_TYPE = Symbol.for("react.suspense"),
  REACT_MEMO_TYPE = Symbol.for("react.memo"),
  REACT_LAZY_TYPE = Symbol.for("react.lazy"),
  REACT_ACTIVITY_TYPE = Symbol.for("react.activity"),
  REACT_VIEW_TRANSITION_TYPE = Symbol.for("react.view_transition"),
  MAYBE_ITERATOR_SYMBOL = Symbol.iterator;
function getIteratorFn(maybeIterable) {
  if (null === maybeIterable || "object" !== typeof maybeIterable) return null;
  maybeIterable =
    (MAYBE_ITERATOR_SYMBOL && maybeIterable[MAYBE_ITERATOR_SYMBOL]) ||
    maybeIterable["@@iterator"];
  return "function" === typeof maybeIterable ? maybeIterable : null;
}
var ReactNoopUpdateQueue = {
    isMounted: function () {
      return !1;
    },
    enqueueForceUpdate: function () {},
    enqueueReplaceState: function () {},
    enqueueSetState: function () {}
  },
  assign = Object.assign,
  emptyObject = {};
function Component(props, context, updater) {
  this.props = props;
  this.context = context;
  this.refs = emptyObject;
  this.updater = updater || ReactNoopUpdateQueue;
}
Component.prototype.isReactComponent = {};
Component.prototype.setState = function (partialState, callback) {
  if (
    "object" !== typeof partialState &&
    "function" !== typeof partialState &&
    null != partialState
  )
    throw Error(
      "takes an object of state variables to update or a function which returns an object of state variables."
    );
  this.updater.enqueueSetState(this, partialState, callback, "setState");
};
Component.prototype.forceUpdate = function (callback) {
  this.updater.enqueueForceUpdate(this, callback, "forceUpdate");
};
function ComponentDummy() {}
ComponentDummy.prototype = Component.prototype;
function PureComponent(props, context, updater) {
  this.props = props;
  this.context = context;
  this.refs = emptyObject;
  this.updater = updater || ReactNoopUpdateQueue;
}
var pureComponentPrototype = (PureComponent.prototype = new ComponentDummy());
pureComponentPrototype.constructor = PureComponent;
assign(pureComponentPrototype, Component.prototype);
pureComponentPrototype.isPureReactComponent = !0;
var isArrayImpl = Array.isArray;
function noop() {}
var ReactSharedInternals = { H: null, A: null, T: null, S: null },
  hasOwnProperty = Object.prototype.hasOwnProperty;
function ReactElement(type, key, props) {
  var refProp = props.ref;
  return {
    $$typeof: REACT_ELEMENT_TYPE,
    type: type,
    key: key,
    ref: void 0 !== refProp ? refProp : null,
    props: props
  };
}
function cloneAndReplaceKey(oldElement, newKey) {
  return ReactElement(oldElement.type, newKey, oldElement.props);
}
function isValidElement(object) {
  return (
    "object" === typeof object &&
    null !== object &&
    object.$$typeof === REACT_ELEMENT_TYPE
  );
}
function escape(key) {
  var escaperLookup = { "=": "=0", ":": "=2" };
  return (
    "$" +
    key.replace(/[=:]/g, function (match) {
      return escaperLookup[match];
    })
  );
}
var userProvidedKeyEscapeRegex = /\/+/g;
function getElementKey(element, index) {
  return "object" === typeof element && null !== element && null != element.key
    ? escape("" + element.key)
    : index.toString(36);
}
function resolveThenable(thenable) {
  switch (thenable.status) {
    case "fulfilled":
      return thenable.value;
    case "rejected":
      throw thenable.reason;
    default:
      switch (
        ("string" === typeof thenable.status
          ? thenable.then(noop, noop)
          : ((thenable.status = "pending"),
            thenable.then(
              function (fulfilledValue) {
                "pending" === thenable.status &&
                  ((thenable.status = "fulfilled"),
                  (thenable.value = fulfilledValue));
              },
              function (error) {
                "pending" === thenable.status &&
                  ((thenable.status = "rejected"), (thenable.reason = error));
              }
            )),
        thenable.status)
      ) {
        case "fulfilled":
          return thenable.value;
        case "rejected":
          throw thenable.reason;
      }
  }
  throw thenable;
}
function mapIntoArray(children, array, escapedPrefix, nameSoFar, callback) {
  var type = typeof children;
  if ("undefined" === type || "boolean" === type) children = null;
  var invokeCallback = !1;
  if (null === children) invokeCallback = !0;
  else
    switch (type) {
      case "bigint":
      case "string":
      case "number":
        invokeCallback = !0;
        break;
      case "object":
        switch (children.$$typeof) {
          case REACT_ELEMENT_TYPE:
          case REACT_PORTAL_TYPE:
            invokeCallback = !0;
            break;
          case REACT_LAZY_TYPE:
            return (
              (invokeCallback = children._init),
              mapIntoArray(
                invokeCallback(children._payload),
                array,
                escapedPrefix,
                nameSoFar,
                callback
              )
            );
        }
    }
  if (invokeCallback)
    return (
      (callback = callback(children)),
      (invokeCallback =
        "" === nameSoFar ? "." + getElementKey(children, 0) : nameSoFar),
      isArrayImpl(callback)
        ? ((escapedPrefix = ""),
          null != invokeCallback &&
            (escapedPrefix =
              invokeCallback.replace(userProvidedKeyEscapeRegex, "$&/") + "/"),
          mapIntoArray(callback, array, escapedPrefix, "", function (c) {
            return c;
          }))
        : null != callback &&
          (isValidElement(callback) &&
            (callback = cloneAndReplaceKey(
              callback,
              escapedPrefix +
                (null == callback.key ||
                (children && children.key === callback.key)
                  ? ""
                  : ("" + callback.key).replace(
                      userProvidedKeyEscapeRegex,
                      "$&/"
                    ) + "/") +
                invokeCallback
            )),
          array.push(callback)),
      1
    );
  invokeCallback = 0;
  var nextNamePrefix = "" === nameSoFar ? "." : nameSoFar + ":";
  if (isArrayImpl(children))
    for (var i = 0; i < children.length; i++)
      (nameSoFar = children[i]),
        (type = nextNamePrefix + getElementKey(nameSoFar, i)),
        (invokeCallback += mapIntoArray(
          nameSoFar,
          array,
          escapedPrefix,
          type,
          callback
        ));
  else if (((i = getIteratorFn(children)), "function" === typeof i))
    for (
      children = i.call(children), i = 0;
      !(nameSoFar = children.next()).done;

    )
      (nameSoFar = nameSoFar.value),
        (type = nextNamePrefix + getElementKey(nameSoFar, i++)),
        (invokeCallback += mapIntoArray(
          nameSoFar,
          array,
          escapedPrefix,
          type,
          callback
        ));
  else if ("object" === type) {
    if ("function" === typeof children.then)
      return mapIntoArray(
        resolveThenable(children),
        array,
        escapedPrefix,
        nameSoFar,
        callback
      );
    array = String(children);
    throw Error(
      "Objects are not valid as a React child (found: " +
        ("[object Object]" === array
          ? "object with keys {" + Object.keys(children).join(", ") + "}"
          : array) +
        "). If you meant to render a collection of children, use an array instead."
    );
  }
  return invokeCallback;
}
function mapChildren(children, func, context) {
  if (null == children) return children;
  var result = [],
    count = 0;
  mapIntoArray(children, result, "", "", function (child) {
    return func.call(context, child, count++);
  });
  return result;
}
function lazyInitializer(payload) {
  if (-1 === payload._status) {
    var ctor = payload._result,
      thenable = ctor();
    thenable.then(
      function (moduleObject) {
        if (0 === payload._status || -1 === payload._status)
          (payload._status = 1),
            (payload._result = moduleObject),
            void 0 === thenable.status &&
              ((thenable.status = "fulfilled"),
              (thenable.value = moduleObject));
      },
      function (error) {
        if (0 === payload._status || -1 === payload._status)
          (payload._status = 2),
            (payload._result = error),
            void 0 === thenable.status &&
              ((thenable.status = "rejected"), (thenable.reason = error));
      }
    );
    -1 === payload._status &&
      ((payload._status = 0), (payload._result = thenable));
  }
  if (1 === payload._status) return payload._result.default;
  throw payload._result;
}
var reportGlobalError =
  "function" === typeof reportError
    ? reportError
    : function (error) {
        if (
          "object" === typeof window &&
          "function" === typeof window.ErrorEvent
        ) {
          var event = new window.ErrorEvent("error", {
            bubbles: !0,
            cancelable: !0,
            message:
              "object" === typeof error &&
              null !== error &&
              "string" === typeof error.message
                ? String(error.message)
                : String(error),
            error: error
          });
          if (!window.dispatchEvent(event)) return;
        } else if (
          "object" === typeof process &&
          "function" === typeof process.emit
        ) {
          process.emit("uncaughtException", error);
          return;
        }
        console.error(error);
      };
function startTransition(scope) {
  var prevTransition = ReactSharedInternals.T,
    currentTransition = {};
  currentTransition.types =
    null !== prevTransition ? prevTransition.types : null;
  ReactSharedInternals.T = currentTransition;
  try {
    var returnValue = scope(),
      onStartTransitionFinish = ReactSharedInternals.S;
    null !== onStartTransitionFinish &&
      onStartTransitionFinish(currentTransition, returnValue);
    "object" === typeof returnValue &&
      null !== returnValue &&
      "function" === typeof returnValue.then &&
      returnValue.then(noop, reportGlobalError);
  } catch (error) {
    reportGlobalError(error);
  } finally {
    null !== prevTransition &&
      null !== currentTransition.types &&
      (prevTransition.types = currentTransition.types),
      (ReactSharedInternals.T = prevTransition);
  }
}
function addTransitionType(type) {
  var transition = ReactSharedInternals.T;
  if (null !== transition) {
    var transitionTypes = transition.types;
    null === transitionTypes
      ? (transition.types = [type])
      : -1 === transitionTypes.indexOf(type) && transitionTypes.push(type);
  } else startTransition(addTransitionType.bind(null, type));
}
var Children = {
  map: mapChildren,
  forEach: function (children, forEachFunc, forEachContext) {
    mapChildren(
      children,
      function () {
        forEachFunc.apply(this, arguments);
      },
      forEachContext
    );
  },
  count: function (children) {
    var n = 0;
    mapChildren(children, function () {
      n++;
    });
    return n;
  },
  toArray: function (children) {
    return (
      mapChildren(children, function (child) {
        return child;
      }) || []
    );
  },
  only: function (children) {
    if (!isValidElement(children))
      throw Error(
        "React.Children.only expected to receive a single React element child."
      );
    return children;
  }
};
__webpack_unused_export__ = REACT_ACTIVITY_TYPE;
__webpack_unused_export__ = Children;
__webpack_unused_export__ = Component;
__webpack_unused_export__ = REACT_FRAGMENT_TYPE;
__webpack_unused_export__ = REACT_PROFILER_TYPE;
__webpack_unused_export__ = PureComponent;
__webpack_unused_export__ = REACT_STRICT_MODE_TYPE;
__webpack_unused_export__ = REACT_SUSPENSE_TYPE;
__webpack_unused_export__ = REACT_VIEW_TRANSITION_TYPE;
__webpack_unused_export__ =
  ReactSharedInternals;
__webpack_unused_export__ = {
  __proto__: null,
  c: function (size) {
    return ReactSharedInternals.H.useMemoCache(size);
  }
};
__webpack_unused_export__ = addTransitionType;
__webpack_unused_export__ = function (fn) {
  return function () {
    return fn.apply(null, arguments);
  };
};
__webpack_unused_export__ = function () {
  return null;
};
__webpack_unused_export__ = function (element, config, children) {
  if (null === element || void 0 === element)
    throw Error(
      "The argument must be a React element, but you passed " + element + "."
    );
  var props = assign({}, element.props),
    key = element.key;
  if (null != config)
    for (propName in (void 0 !== config.key && (key = "" + config.key), config))
      !hasOwnProperty.call(config, propName) ||
        "key" === propName ||
        "__self" === propName ||
        "__source" === propName ||
        ("ref" === propName && void 0 === config.ref) ||
        (props[propName] = config[propName]);
  var propName = arguments.length - 2;
  if (1 === propName) props.children = children;
  else if (1 < propName) {
    for (var childArray = Array(propName), i = 0; i < propName; i++)
      childArray[i] = arguments[i + 2];
    props.children = childArray;
  }
  return ReactElement(element.type, key, props);
};
__webpack_unused_export__ = function (defaultValue) {
  defaultValue = {
    $$typeof: REACT_CONTEXT_TYPE,
    _currentValue: defaultValue,
    _currentValue2: defaultValue,
    _threadCount: 0,
    Provider: null,
    Consumer: null
  };
  defaultValue.Provider = defaultValue;
  defaultValue.Consumer = {
    $$typeof: REACT_CONSUMER_TYPE,
    _context: defaultValue
  };
  return defaultValue;
};
__webpack_unused_export__ = function (type, config, children) {
  var propName,
    props = {},
    key = null;
  if (null != config)
    for (propName in (void 0 !== config.key && (key = "" + config.key), config))
      hasOwnProperty.call(config, propName) &&
        "key" !== propName &&
        "__self" !== propName &&
        "__source" !== propName &&
        (props[propName] = config[propName]);
  var childrenLength = arguments.length - 2;
  if (1 === childrenLength) props.children = children;
  else if (1 < childrenLength) {
    for (var childArray = Array(childrenLength), i = 0; i < childrenLength; i++)
      childArray[i] = arguments[i + 2];
    props.children = childArray;
  }
  if (type && type.defaultProps)
    for (propName in ((childrenLength = type.defaultProps), childrenLength))
      void 0 === props[propName] &&
        (props[propName] = childrenLength[propName]);
  return ReactElement(type, key, props);
};
__webpack_unused_export__ = function () {
  return { current: null };
};
__webpack_unused_export__ = function (render) {
  return { $$typeof: REACT_FORWARD_REF_TYPE, render: render };
};
__webpack_unused_export__ = isValidElement;
__webpack_unused_export__ = function (ctor) {
  return {
    $$typeof: REACT_LAZY_TYPE,
    _payload: { _status: -1, _result: ctor },
    _init: lazyInitializer
  };
};
__webpack_unused_export__ = function (type, compare) {
  return {
    $$typeof: REACT_MEMO_TYPE,
    type: type,
    compare: void 0 === compare ? null : compare
  };
};
__webpack_unused_export__ = startTransition;
__webpack_unused_export__ = function () {
  return ReactSharedInternals.H.useCacheRefresh();
};
__webpack_unused_export__ = function (usable) {
  return ReactSharedInternals.H.use(usable);
};
__webpack_unused_export__ = function (action, initialState, permalink) {
  return ReactSharedInternals.H.useActionState(action, initialState, permalink);
};
__webpack_unused_export__ = function (callback, deps) {
  return ReactSharedInternals.H.useCallback(callback, deps);
};
__webpack_unused_export__ = function (Context) {
  return ReactSharedInternals.H.useContext(Context);
};
__webpack_unused_export__ = function () {};
__webpack_unused_export__ = function (value, initialValue) {
  return ReactSharedInternals.H.useDeferredValue(value, initialValue);
};
__webpack_unused_export__ = function (create, deps) {
  return ReactSharedInternals.H.useEffect(create, deps);
};
__webpack_unused_export__ = function (callback) {
  return ReactSharedInternals.H.useEffectEvent(callback);
};
__webpack_unused_export__ = function () {
  return ReactSharedInternals.H.useId();
};
__webpack_unused_export__ = function (ref, create, deps) {
  return ReactSharedInternals.H.useImperativeHandle(ref, create, deps);
};
__webpack_unused_export__ = function (create, deps) {
  return ReactSharedInternals.H.useInsertionEffect(create, deps);
};
__webpack_unused_export__ = function (create, deps) {
  return ReactSharedInternals.H.useLayoutEffect(create, deps);
};
__webpack_unused_export__ = function (create, deps) {
  return ReactSharedInternals.H.useMemo(create, deps);
};
__webpack_unused_export__ = function (passthrough, reducer) {
  return ReactSharedInternals.H.useOptimistic(passthrough, reducer);
};
__webpack_unused_export__ = function (reducer, initialArg, init) {
  return ReactSharedInternals.H.useReducer(reducer, initialArg, init);
};
__webpack_unused_export__ = function (initialValue) {
  return ReactSharedInternals.H.useRef(initialValue);
};
__webpack_unused_export__ = function (initialState) {
  return ReactSharedInternals.H.useState(initialState);
};
__webpack_unused_export__ = function (
  subscribe,
  getSnapshot,
  getServerSnapshot
) {
  return ReactSharedInternals.H.useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot
  );
};
__webpack_unused_export__ = function () {
  return ReactSharedInternals.H.useTransition();
};
__webpack_unused_export__ = "19.3.0";


/***/ })

/******/ });
/************************************************************************/
/******/ // The module cache
/******/ var __webpack_module_cache__ = {};
/******/ 
/******/ // The require function
/******/ function __webpack_require__(moduleId) {
/******/ 	// Check if module is in cache
/******/ 	var cachedModule = __webpack_module_cache__[moduleId];
/******/ 	if (cachedModule !== undefined) {
/******/ 		return cachedModule.exports;
/******/ 	}
/******/ 	// Create a new module (and put it into the cache)
/******/ 	var module = __webpack_module_cache__[moduleId] = {
/******/ 		// no module.id needed
/******/ 		// no module.loaded needed
/******/ 		exports: {}
/******/ 	};
/******/ 
/******/ 	// Execute the module function
/******/ 	__webpack_modules__[moduleId](module, module.exports, __webpack_require__);
/******/ 
/******/ 	// Return the exports of the module
/******/ 	return module.exports;
/******/ }
/******/ 
/************************************************************************/
/******/ /* webpack/runtime/define property getters */
/******/ (() => {
/******/ 	// define getter functions for harmony exports
/******/ 	__webpack_require__.d = (exports, definition) => {
/******/ 		for(var key in definition) {
/******/ 			if(__webpack_require__.o(definition, key) && !__webpack_require__.o(exports, key)) {
/******/ 				Object.defineProperty(exports, key, { enumerable: true, get: definition[key] });
/******/ 			}
/******/ 		}
/******/ 	};
/******/ })();
/******/ 
/******/ /* webpack/runtime/hasOwnProperty shorthand */
/******/ (() => {
/******/ 	__webpack_require__.o = (obj, prop) => (Object.prototype.hasOwnProperty.call(obj, prop))
/******/ })();
/******/ 
/************************************************************************/
var __webpack_exports__ = {};

// EXPORTS
__webpack_require__.d(__webpack_exports__, {
  bV: () => (/* reexport */ computeStats),
  Xw: () => (/* reexport */ drawGrid),
  nJ: () => (/* reexport */ drawRing),
  S$: () => (/* reexport */ drawSkyline),
  tN: () => (/* reexport */ drawTerminal),
  im: () => (/* reexport */ formatDay),
  LD: () => (/* reexport */ gridDuration),
  CB: () => (/* reexport */ hitTest),
  cr: () => (/* reexport */ loadContributions),
  uF: () => (/* reexport */ trimEmptyStart)
});

;// ../data/github.json
const github_namespaceObject = /*#__PURE__*/JSON.parse('{"iD":"xkudcobi","ni":"2025-11-02","tQ":[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,5,1,0,0,0,0,0,0,0,0,0,0,0,0,0,6,1,1,1,0,0,0,0,0,0,0,0,0,0,0,6,0,3,1,0,0,0,0,0,0,0,0,11,18,0,1,9,6,0,0,0,0,5,0,0,0,0,0,0,0,20,0,0,13,7,28,20,27,38,16,14,0,0,0,0,0,0,0,0,5,19,37,7,24,7,35,35,44,55,39,25,20,2,4,11,8,0,0,0,0,0,0,0,0,0,0,0,0,0,3,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,17,12],"yr":"0000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000011000000000000011110000000000010110000000012011100001000000020011322322000000001231213344322111100000000000001000000000000000121"}');
;// ../data/activity-extra.json
const activity_extra_namespaceObject = /*#__PURE__*/JSON.parse('{"2025-11-10":1,"2025-11-17":1,"2025-11-24":1,"2025-11-25":2,"2025-12-01":2,"2025-12-05":3,"2025-12-07":2,"2025-12-08":2,"2025-12-11":2,"2025-12-15":1,"2025-12-16":3,"2025-12-18":4,"2025-12-20":1,"2025-12-23":3,"2026-01-05":3,"2026-01-06":3,"2026-01-07":2,"2026-01-08":4,"2026-01-12":6,"2026-01-13":15,"2026-01-14":5,"2026-01-18":6,"2026-01-19":3,"2026-01-20":6,"2026-01-21":6,"2026-01-22":6,"2026-01-23":6,"2026-01-26":17,"2026-01-27":2,"2026-01-28":2,"2026-01-29":2,"2026-01-30":2,"2026-02-02":3,"2026-02-03":4,"2026-02-05":5,"2026-02-13":3,"2026-02-17":4,"2026-02-23":3,"2026-02-25":1,"2026-03-02":6,"2026-03-03":2,"2026-03-04":16,"2026-03-05":3,"2026-03-06":7,"2026-03-08":6,"2026-03-10":3,"2026-03-11":18,"2026-03-12":17,"2026-03-13":4,"2026-03-16":3,"2026-03-17":7,"2026-03-18":3,"2026-03-19":7,"2026-03-20":5,"2026-03-21":4,"2026-03-22":1,"2026-03-23":3,"2026-03-25":3,"2026-03-26":2,"2026-03-27":2,"2026-03-30":6,"2026-03-31":3,"2026-04-03":5,"2026-04-06":6,"2026-04-07":4,"2026-04-09":4,"2026-04-10":3,"2026-04-11":17,"2026-04-13":3,"2026-04-14":2,"2026-04-16":2,"2026-04-17":2,"2026-04-20":3,"2026-04-21":1,"2026-04-23":4,"2026-04-27":2,"2026-04-29":4,"2026-04-30":17,"2026-05-01":6,"2026-05-04":1,"2026-05-05":3,"2026-05-06":5,"2026-05-07":2,"2026-05-08":4,"2026-05-12":4,"2026-05-13":1,"2026-05-14":3,"2026-05-15":2,"2026-05-18":1,"2026-05-19":5,"2026-05-20":3,"2026-05-21":2,"2026-05-22":3,"2026-05-25":4,"2026-05-26":4,"2026-05-27":5,"2026-05-28":16,"2026-06-04":1,"2026-06-05":4,"2026-06-08":2,"2026-06-09":3,"2026-06-12":4,"2026-06-15":2,"2026-06-19":3,"2026-06-20":1,"2026-06-22":4,"2026-06-23":2,"2026-06-25":15,"2026-06-26":5}');
;// ../src/lib/contributions.ts

// GitHub dışındaki işler (müşteri işleri, tasarım, toplantı…): { "2026-01-05": 4, … }. GitHub verisinin üstüne eklenir.

const RAMP = ["#e7e7e3", "#9be9a8", "#40c463", "#30a14e", "#216e39"];
const GREEN = "#40c463";
/** GitHub'ın bu profil için kullandığı eşiklere göre yoğunluk seviyesi (1–13, 14–27, 28–39, 40+) */
const levelFor = (n) => (n <= 0 ? 0 : n <= 13 ? 1 : n <= 27 ? 2 : n <= 39 ? 3 : 4);
function loadContributions() {
    const counts = [...github_namespaceObject.tQ];
    const levels = github_namespaceObject.yr.split("").map(Number);
    const offset = new Date(github_namespaceObject.ni + "T00:00:00Z").getUTCDay();
    const t0 = Date.parse(github_namespaceObject.ni + "T00:00:00Z");
    for (const [day, n] of Object.entries(activity_extra_namespaceObject)) {
        const i = Math.round((Date.parse(day + "T00:00:00Z") - t0) / 86_400_000);
        if (i < 0 || i >= counts.length)
            continue;
        counts[i] += n;
        levels[i] = Math.max(levels[i], levelFor(counts[i]));
    }
    return {
        login: github_namespaceObject.iD,
        start: github_namespaceObject.ni,
        total: counts.reduce((a, b) => a + b, 0),
        counts,
        levels,
        offset,
        weeks: Math.ceil((counts.length + offset) / 7),
    };
}
function dateOf(c, i) {
    const d = new Date(c.start + "T00:00:00Z");
    d.setUTCDate(d.getUTCDate() + i);
    return d;
}
function formatDay(c, i) {
    return dateOf(c, i).toLocaleDateString("tr-TR", {
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "UTC",
    });
}
function computeStats(c) {
    const { counts } = c;
    let best = { index: 0, count: 0 };
    let activeDays = 0;
    let longest = 0;
    let run = 0;
    counts.forEach((n, i) => {
        if (n > best.count)
            best = { index: i, count: n };
        if (n > 0) {
            activeDays++;
            run++;
            longest = Math.max(longest, run);
        }
        else
            run = 0;
    });
    // Güncel seri: bugünden geriye, ilk boş güne kadar (bugün boşsa dünden başla)
    let end = counts.length - 1;
    if (counts[end] === 0)
        end--;
    let start = end;
    while (start >= 0 && counts[start] > 0)
        start--;
    start++;
    const length = Math.max(0, end - start + 1);
    return {
        total: c.total,
        activeDays,
        best,
        currentStreak: { start, end, length },
        longestStreak: longest,
    };
}
/** Baştaki tamamen boş haftaları atar (1 hafta pay bırakır); dar ekranda grafik daha büyük çizilsin diye. */
function trimEmptyStart(c) {
    const first = c.counts.findIndex((n) => n > 0);
    if (first < 0)
        return c;
    return lastWeeks(c, c.weeks - Math.max(0, Math.floor((first + c.offset) / 7) - 1));
}
/** Yalnızca son `k` haftayı bırakır (dar ekranlarda grafik okunur boyda kalsın diye). */
function lastWeeks(c, k) {
    if (k >= c.weeks)
        return c;
    const drop = (c.weeks - k) * 7 - c.offset;
    const counts = c.counts.slice(drop);
    return {
        ...c,
        start: dateOf(c, drop).toISOString().slice(0, 10),
        counts,
        levels: c.levels.slice(drop),
        total: counts.reduce((a, b) => a + b, 0),
        offset: 0,
        weeks: Math.ceil(counts.length / 7),
    };
}

// EXTERNAL MODULE: ../node_modules/react/index.js
var react = __webpack_require__(696);
;// ../src/components/graph/useCanvas.ts
"use client";

/**
 * Bir canvas'ı DPR'ye göre boyutlar (en fazla 2x), %40'ı görünür olunca oynatır,
 * requestAnimationFrame'i yalnızca görünürken ve animasyon sürerken çalıştırır.
 */
function useCanvas(draw, onTime) {
    const ref = useRef(null);
    const drawRef = useRef(draw);
    const onTimeRef = useRef(onTime);
    const api = useRef({ replay: () => { }, redraw: () => { } });
    useEffect(() => {
        drawRef.current = draw;
        onTimeRef.current = onTime;
    });
    useEffect(() => {
        const canvas = ref.current;
        if (!canvas)
            return;
        const ctx = canvas.getContext("2d");
        if (!ctx)
            return;
        const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        let w = 0;
        let h = 0;
        let raf = 0;
        let visible = false;
        let running = false;
        let started = null;
        const now = () => (reduced ? Infinity : started === null ? 0 : performance.now() - started);
        const render = () => {
            ctx.clearRect(0, 0, w, h);
            const t = now();
            const more = drawRef.current({ ctx, w, h, t });
            onTimeRef.current?.(t);
            return more;
        };
        const loop = () => {
            const more = render();
            if (visible && more)
                raf = requestAnimationFrame(loop);
            else
                running = false;
        };
        const start = () => {
            if (running)
                return;
            running = true;
            raf = requestAnimationFrame(loop);
        };
        const resize = () => {
            const r = canvas.getBoundingClientRect();
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            w = r.width;
            h = r.height;
            canvas.width = Math.round(w * dpr);
            canvas.height = Math.round(h * dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            render();
        };
        const ro = new ResizeObserver(resize);
        ro.observe(canvas);
        const io = new IntersectionObserver(([e]) => {
            visible = e.isIntersecting;
            if (visible) {
                if (started === null)
                    started = performance.now();
                start();
            }
        }, { threshold: 0.4 });
        io.observe(canvas);
        api.current.replay = () => {
            started = performance.now();
            start();
        };
        api.current.redraw = () => {
            if (!running)
                render();
        };
        return () => {
            cancelAnimationFrame(raf);
            ro.disconnect();
            io.disconnect();
        };
    }, []);
    return { ref, api };
}
/* ---------- küçük yardımcılar ---------- */
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const easeOut = (p) => 1 - Math.pow(1 - p, 3);
const easeBack = (p) => {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2);
};
const hexCache = new Map();
function rgb(hex) {
    let v = hexCache.get(hex);
    if (!v) {
        const n = parseInt(hex.slice(1), 16);
        v = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
        hexCache.set(hex, v);
    }
    return v;
}
function mix(a, b, p) {
    const x = rgb(a);
    const y = rgb(b);
    const c = x.map((v, i) => Math.round(v + (y[i] - v) * p));
    return `rgb(${c[0]},${c[1]},${c[2]})`;
}
function cssVar(name, fallback) {
    if (typeof window === "undefined")
        return fallback;
    return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;
}

;// ../src/components/graph/draw.ts


/** Alttaki seçici için ayrılan alan */
const BAR = 96;
const FLOOR = "#dcdcd7";
const pos = (c, i) => {
    const p = i + c.offset;
    return { col: Math.floor(p / 7), row: p % 7 };
};
const lerp = (a, b, p) => a + (b - a) * p;
const easeInOut = (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
function poly(ctx, pts) {
    ctx.beginPath();
    ctx.moveTo(pts[0], pts[1]);
    for (let k = 2; k < pts.length; k += 2)
        ctx.lineTo(pts[k], pts[k + 1]);
    ctx.closePath();
}
function hitTest(hits, x, y) {
    // en son çizilen en öndedir
    for (let h = hits.length - 1; h >= 0; h--) {
        const p = hits[h].poly;
        let inside = false;
        for (let a = 0, b = p.length - 2; a < p.length; b = a, a += 2) {
            const [xa, ya, xb, yb] = [p[a], p[a + 1], p[b], p[b + 1]];
            if (ya > y !== yb > y && x < ((xb - xa) * (y - ya)) / (yb - ya) + xa)
                inside = !inside;
        }
        if (inside)
            return hits[h].i;
    }
    return -1;
}
/* ================= Izgara ================= */
const gridDuration = (c) => (c.weeks + 6 * 1.6) * 22 + 1100;
function gridLayout(c, w, h) {
    const ah = h - BAR;
    const pitch = Math.min((w * 0.88) / c.weeks, (ah * 0.4) / 7);
    return { pitch, gap: pitch * 0.2, ox: (w - pitch * c.weeks) / 2, oy: (ah - pitch * 7) / 2 };
}
function drawGrid({ ctx, w, h, t }, sc) {
    const { c, hover, hits } = sc;
    const { pitch, gap, ox, oy } = gridLayout(c, w, h);
    const cell = pitch - gap;
    hits.length = 0;
    for (let i = 0; i < c.counts.length; i++) {
        const { col, row } = pos(c, i);
        const delay = (col + row * 1.6) * 22;
        const p = clamp((t - delay) / 560);
        if (p <= 0)
            continue;
        const lvl = c.levels[i];
        const fade = clamp((t - delay - 380) / 700);
        ctx.fillStyle = fade < 1 ? mix(GREEN, RAMP[lvl], fade) : RAMP[lvl];
        const size = cell * (0.2 + 0.8 * easeBack(p));
        const x = ox + col * pitch + gap / 2 + (cell - size) / 2;
        const y = oy + row * pitch + gap / 2 + (cell - size) / 2;
        ctx.beginPath();
        ctx.roundRect(x, y, size, size, Math.max(1, size * 0.18));
        ctx.fill();
        if (i === hover) {
            ctx.strokeStyle = "#111";
            ctx.lineWidth = 1.5;
            ctx.stroke();
        }
        hits.push({ i, poly: [x, y, x + size, y, x + size, y + size, x, y + size] });
    }
    return t < gridDuration(c);
}
/* ================= Silüet (ızgaradan yatarak doğar) ================= */
const MORPH = 1100;
function drawSkyline({ ctx, w, h, t }, sc) {
    const { c, s, hover, hits } = sc;
    const g = gridLayout(c, w, h);
    const ah = h - BAR;
    const s0 = Math.min((w * 0.9) / (c.weeks + 4), (ah * 0.9) / 16);
    const dx = s0 * 0.45;
    const dy = s0 * 0.32;
    const bw = s0 * 0.8;
    const ddx = dx * 0.8;
    const ddy = -dy * 0.8;
    const Hmax = Math.min(ah * 0.56, s0 * 26);
    const k = Hmax / Math.sqrt(Math.max(1, s.best.count));
    const x0 = (w - s0 * (c.weeks + 3.9)) / 2;
    const y0 = (ah + 6 * dy + Hmax) / 2 + s0;
    const m = easeInOut(clamp(t / MORPH));
    const t2 = t - MORPH;
    let busy = t2 < c.weeks * 30 + 6 * 35 + 800;
    hits.length = 0;
    // arkadan öne (0. satır en arkada), soldan sağa
    for (let row = 0; row < 7; row++) {
        for (let col = 0; col < c.weeks; col++) {
            const i = col * 7 + row - c.offset;
            if (i < 0 || i >= c.counts.length)
                continue;
            const lvl = c.levels[i];
            const n = c.counts[i];
            const back = 6 - row;
            const bx = x0 + col * s0 + back * dx;
            const by = y0 - back * dy;
            const base = lvl ? RAMP[lvl] : FLOOR;
            if (m < 1) {
                // düz ızgara karesi → eğik zemin dörtgeni
                const cell = g.pitch - g.gap;
                const gx = g.ox + col * g.pitch + g.gap / 2;
                const gy = g.oy + row * g.pitch + g.gap / 2;
                const G = [gx, gy, gx + cell, gy, gx + cell, gy + cell, gx, gy + cell];
                const F = [bx + ddx, by + ddy, bx + bw + ddx, by + ddy, bx + bw, by, bx, by];
                const P = G.map((v, j) => lerp(v, F[j], m));
                ctx.fillStyle = lvl ? RAMP[lvl] : mix(RAMP[0], FLOOR, m);
                poly(ctx, P);
                ctx.fill();
                hits.push({ i, poly: P });
                continue;
            }
            const p = n ? easeOut(clamp((t2 - col * 30 - row * 35) / 700)) : 0;
            const H = Math.sqrt(n) * k * p;
            const lit = clamp(H / 6);
            const hex = [bx, by, bx + bw, by, bx + bw + ddx, by + ddy, bx + bw + ddx, by - H + ddy, bx + ddx, by - H + ddy, bx, by - H];
            hits.push({ i, poly: hex });
            if (H > 0.5) {
                ctx.fillStyle = base;
                ctx.fillRect(bx, by - H, bw, H);
                ctx.fillStyle = mix(base, "#000000", 0.28);
                poly(ctx, [bx + bw, by, bx + bw + ddx, by + ddy, bx + bw + ddx, by - H + ddy, bx + bw, by - H]);
                ctx.fill();
            }
            ctx.fillStyle = mix(base, "#ffffff", 0.35 * lit);
            poly(ctx, [bx, by - H, bx + bw, by - H, bx + bw + ddx, by - H + ddy, bx + ddx, by - H + ddy]);
            ctx.fill();
            if (i === hover) {
                ctx.strokeStyle = "#111";
                ctx.lineWidth = 1.25;
                poly(ctx, hex);
                ctx.stroke();
            }
        }
    }
    if (m < 1)
        busy = true;
    return busy;
}
/* ================= Halka ================= */
const RING = 2800;
function drawRing({ ctx, w, h, t }, sc) {
    const { c, hover, hits } = sc;
    const ah = h - BAR;
    const cx = w / 2;
    const cy = ah / 2 + 12;
    const R = Math.min(w * 0.46, ah * 0.44);
    const R0 = R * 0.42;
    const tr = (R - R0) / 7;
    const step = (Math.PI * 2) / c.weeks;
    const sweep = clamp(t / RING) * Math.PI * 2;
    hits.length = 0;
    for (let i = 0; i < c.counts.length; i++) {
        const { col, row } = pos(c, i);
        const rel = col * step;
        const local = clamp((sweep - rel) / 0.5);
        if (local <= 0)
            continue;
        const a0 = -Math.PI / 2 + rel + step * 0.08;
        const a1 = a0 + step * 0.84;
        const inner = R0 + row * tr + tr * 0.1;
        const outer = inner + tr * 0.8 * (0.4 + 0.6 * easeBack(local));
        ctx.fillStyle = local < 1 ? mix(GREEN, RAMP[c.levels[i]], local) : RAMP[c.levels[i]];
        ctx.beginPath();
        ctx.arc(cx, cy, outer, a0, a1);
        ctx.arc(cx, cy, inner, a1, a0, true);
        ctx.closePath();
        ctx.fill();
        if (i === hover) {
            ctx.strokeStyle = "#111";
            ctx.lineWidth = 1.5;
            ctx.stroke();
        }
        const q = (r, a) => [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
        hits.push({ i, poly: [...q(inner, a0), ...q(outer, a0), ...q(outer, a1), ...q(inner, a1)] });
    }
    if (sweep < Math.PI * 2) {
        const a = -Math.PI / 2 + sweep;
        ctx.strokeStyle = "#111";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * R0 * 0.82, cy + Math.sin(a) * R0 * 0.82);
        ctx.lineTo(cx + Math.cos(a) * (R + 6), cy + Math.sin(a) * (R + 6));
        ctx.stroke();
    }
    return t < RING + 500;
}
/* ================= Terminal ================= */
const CMD = "$ cat github.log isler.log | yil --ciz";
const GLYPHS = ".:+#@";
const NOISE = "!%&*=?/\\<>{}[]~^$";
const TCOLORS = ["#3a3a3e", "#9be9a8", "#40c463", "#3ddc72", "#7ee39a"];
function hash(a, b) {
    let x = (a * 374761393 + b * 668265263) | 0;
    x = (x ^ (x >>> 13)) * 1274126177;
    return ((x ^ (x >>> 16)) >>> 0) / 4294967295;
}
function drawTerminal({ ctx, w, h, t }, sc) {
    const { c, s, hits } = sc;
    hits.length = 0;
    ctx.fillStyle = "#1a1a1c";
    ctx.fillRect(0, 0, w, h);
    const ah = h - BAR;
    const mono = cssVar("--font-geist-mono", "monospace");
    const bw = Math.min(w * 0.88, 1180);
    const pitch = bw / c.weeks;
    const fs = Math.max(11, Math.min(15, w / 80));
    const gridH = pitch * 1.45 * 7;
    const blockH = fs * 2.8 + gridH + fs * 2.4;
    const left = (w - bw) / 2;
    const top = (ah - blockH) / 2;
    ctx.font = `${fs}px ${mono}`;
    ctx.textBaseline = "top";
    ctx.textAlign = "left";
    const typed = Math.floor(clamp(t / 1100) * CMD.length);
    ctx.fillStyle = "#e6e6e6";
    ctx.fillText(CMD.slice(0, typed), left, top);
    if (typed < CMD.length || Math.floor(t / 450) % 2 === 0 || t === Infinity) {
        const cw = ctx.measureText(CMD.slice(0, typed)).width;
        ctx.fillRect(left + cw + 3, top, fs * 0.6, fs * 1.15);
    }
    const gy = top + fs * 2.8;
    const gfs = Math.max(8, pitch * 1.15);
    ctx.font = `${gfs}px ${mono}`;
    ctx.textAlign = "center";
    const frame = Math.floor(t / 70);
    for (let i = 0; i < c.counts.length; i++) {
        const { col, row } = pos(c, i);
        const begin = 1150 + col * 18;
        if (t < begin)
            continue;
        const settle = begin + 260 + hash(i, 7) * 500;
        const x = left + col * pitch + pitch / 2;
        const y = gy + row * pitch * 1.45;
        if (t < settle) {
            ctx.fillStyle = "#6e6e73";
            ctx.fillText(NOISE[Math.floor(hash(i, frame) * NOISE.length)], x, y);
        }
        else {
            const l = c.levels[i];
            ctx.fillStyle = TCOLORS[l];
            ctx.fillText(GLYPHS[l], x, y);
        }
    }
    if (t > 1150 + c.weeks * 18 + 800) {
        ctx.font = `${fs}px ${mono}`;
        ctx.textAlign = "left";
        ctx.fillStyle = "#8e8e93";
        ctx.fillText(`→ ${s.total} katkı · ${s.activeDays} aktif gün · en uzun seri ${s.longestStreak} gün`, left, gy + gridH + fs);
    }
    // imleç yanıp sönmeye devam etsin diye döngü açık kalır
    return t !== Infinity;
}

;// ./src/activity-drawing.ts



var __webpack_exports__computeStats = __webpack_exports__.bV;
var __webpack_exports__drawGrid = __webpack_exports__.Xw;
var __webpack_exports__drawRing = __webpack_exports__.nJ;
var __webpack_exports__drawSkyline = __webpack_exports__.S$;
var __webpack_exports__drawTerminal = __webpack_exports__.tN;
var __webpack_exports__formatDay = __webpack_exports__.im;
var __webpack_exports__gridDuration = __webpack_exports__.LD;
var __webpack_exports__hitTest = __webpack_exports__.CB;
var __webpack_exports__loadContributions = __webpack_exports__.cr;
var __webpack_exports__trimEmptyStart = __webpack_exports__.uF;
export { __webpack_exports__computeStats as computeStats, __webpack_exports__drawGrid as drawGrid, __webpack_exports__drawRing as drawRing, __webpack_exports__drawSkyline as drawSkyline, __webpack_exports__drawTerminal as drawTerminal, __webpack_exports__formatDay as formatDay, __webpack_exports__gridDuration as gridDuration, __webpack_exports__hitTest as hitTest, __webpack_exports__loadContributions as loadContributions, __webpack_exports__trimEmptyStart as trimEmptyStart };
