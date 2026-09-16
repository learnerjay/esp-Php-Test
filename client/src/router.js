/************************************************************************
 * This file is part of EspoCRM.
 *
 * EspoCRM – Open Source CRM application.
 * Copyright (C) 2014-2026 EspoCRM, Inc.
 * Website: https://www.espocrm.com
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Affero General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
 * GNU Affero General Public License for more details.
 *
 * You should have received a copy of the GNU Affero General Public License
 * along with this program. If not, see <https://www.gnu.org/licenses/>.
 *
 * The interactive user interfaces in modified source and object code versions
 * of this program must display Appropriate Legal Notices, as required under
 * Section 5 of the GNU Affero General Public License version 3.
 *
 * In accordance with Section 7(b) of the GNU Affero General Public License version 3,
 * these Appropriate Legal Notices must retain the display of the "EspoCRM" word.
 ************************************************************************/

import Backbone from 'backbone';
import {Events} from 'bullbone';
import _ from 'underscore';
import Ui from 'ui';
const logger = console;

/**
 * On route.
 *
 * @event Router#route
 * @param {string} name A route name.
 * @param {any[]} args Arguments.
 */

/**
 * After dispatch.
 *
 * @event Router#routed
 * @param {{
 *   controller: string,
 *   action:string,
 *   options: Object.<string,*>,
 * }} data A route data.
 */

/**
 * Subscribe.
 *
 * @function on
 * @memberof Router#
 * @param {string} event An event.
 * @param {function(*): void} callback A callback.
 */

/**
 * Subscribe once.
 *
 * @function once
 * @memberof Router#
 * @param {string} event An event.
 * @param {function(): void} callback A callback.
 */

/**
 * Unsubscribe.
 *
 * @function off
 * @memberof Router#
 * @param {string} event An event.
 */

/**
 * Trigger an event.
 *
 * @function trigger
 * @memberof Router#
 * @param {string} event An event.
 */

const optionalParam = /\((.*?)\)/g;
const namedParam = /(\(\?)?:\w+/g;
const splatParam = /\*\w+/g;
// noinspection RegExpRedundantEscape
const escapeRegExp = /[\-{}\[\]+?.,\\\^$|#\s]/g;


/**
 * A router.
 *
 * Based on the Backbone.js router.
 */
export default class Router {

    /**
     * @private
     */
    routeList = [
        {
            route: "clearCache",
            resolution: "clearCache"
        },
        {
            route: ":controller/view/:id/:options",
            resolution: "view"
        },
        {
            route: ":controller/view/:id",
            resolution: "view"
        },
        {
            route: ":controller/edit/:id/:options",
            resolution: "edit"
        },
        {
            route: ":controller/edit/:id",
            resolution: "edit"
        },
        {
            route: ":controller/create",
            resolution: "create"
        },
        {
            route: ":controller/related/:id/:link",
            resolution: "related"
        },
        {
            route: ":controller/:action/:options",
            resolution: "action",
            order: 100
        },
        {
            route: ":controller/:action",
            resolution: "action",
            order: 200
        },
        {
            route: ":controller",
            resolution: "defaultAction",
            order: 300
        },
        {
            route: "*actions",
            resolution: "home",
            order: 500
        },
    ]

    constructor(options) {
		logger.info(`>>> Entering constructor(options=${options})`);
        options || (options = {});

        if (options.routes) {
            this.routes = options.routes;
        }

		logger.debug(`constructor(options=${options}): this.routes → ${this.routes}`);
        this.initialize(options);
		logger.info(`<<< Exiting constructor(options=${options})`);
    }

    /**
     * @private
     * @param route
     * @return {RegExp}
     */
    _routeToRegExp(route) {
		logger.info(`>>> Entering _routeToRegExp(route=${route})`);
        route = route.replace(escapeRegExp, '\\$&')
            .replace(optionalParam, '(?:$1)?')
            .replace(namedParam, (match, optional) => optional ? match : '([^/?]+)')
            .replace(splatParam, '([^?]*?)');

		logger.info(`<<< Exiting _routeToRegExp(route=${route})`);
        return new RegExp('^' + route + '(?:\\?([\\s\\S]*))?$');
    }

    /**
     * @param route
     * @param fragment
     * @return {*}
     * @private
     */
    _extractParameters(route, fragment) {
		logger.info(`>>> Entering _extractParameters(route=${route},fragment=${fragment})`);
        const params = route.exec(fragment).slice(1);

        return _.map(params, (param, i) => {
            if (i === params.length - 1) {
				logger.info(`<<< Exiting _extractParameters(route=${route},fragment=${fragment})`);
                return param || null;
            }

            return param ? decodeURIComponent(param) : null;
        });
    }

    /**
     * @private
     */
    setupRoutes() {
		logger.info('>>> Entering setupRoutes()');
        this.routeParams = {};

        if (this.options.routes) {
			logger.debug(`setupRoutes(): this.routeParams → ${this.routeParams}`);
            const routeList = [];

			logger.debug(`setupRoutes(): routeList → ${routeList}`);
            Object.keys(this.options.routes).forEach(route => {
                const item = this.options.routes[route];

                routeList.push({
                    route: route,
                    resolution: item.resolution || 'defaultRoute',
                    order: item.order || 0
                });

                this.routeParams[route] = item.params || {};
            });

            this.routeList = Espo.Utils.clone(this.routeList);

            routeList.forEach(item => {
                this.routeList.push(item);
            });

            this.routeList = this.routeList.sort((v1, v2) => {
                return (v1.order || 0) - (v2.order || 0);
            });
        }

        this.routeList.reverse().forEach(item => {
            this.route(item.route, item.resolution);
        });
		logger.info('<<< Exiting setupRoutes()');
    }

    /**
     * @private
     */
    _last = null

    /**
     * Whether a confirm-leave-out was set.
     *
     * @public
     * @type {boolean}
     */
    confirmLeaveOut = false

    /**
     * Whether back has been processed.
     *
     * @public
     * @type {boolean}
     */
    backProcessed = false

    /**
     * @type {string}
     * @internal
     */
    confirmLeaveOutMessage = 'Are you sure?'

    /**
     * @type {string}
     * @internal
     */
    confirmLeaveOutConfirmText = 'Yes'

    /**
     * @type {string}
     * @internal
     */
    confirmLeaveOutCancelText = 'No'

    /**
     * @private
     */
    initialize(options) {
		logger.info(`>>> Entering initialize(options=${options})`);
        this.options = options || {};
        this.setupRoutes();
		logger.debug(`initialize(options=${options}): options → ${options}`);
		logger.debug(`initialize(options=${options}): this.options → ${this.options}`);

        this._isReturn = false;
        this.history = [];
		logger.debug(`initialize(options=${options}): this._isReturn → ${this._isReturn}`);

        let hashHistory = [window.location.hash];
		logger.debug(`initialize(options=${options}): this.history → ${this.history}`);

        window.addEventListener('hashchange', () => {
            const hash = window.location.hash;

            if (
                hashHistory.length > 1 &&
                hashHistory[hashHistory.length - 2] === hash
            ) {
                hashHistory = hashHistory.slice(0, -1);

                this.backProcessed = true;
                setTimeout(() => this.backProcessed = false, 50);
				logger.debug(`initialize(options=${options}): this.backProcessed → ${this.backProcessed}`);

                return;
            }

            hashHistory.push(hash);
        });

        this.on('route', () => {
            this.history.push(Backbone.history.fragment);
        });

        window.addEventListener('beforeunload', event => {
            event = event || window.event;

            if (
                this.confirmLeaveOut ||
                this._leaveOutMap.size ||
                this._windowLeaveOutMap.size
            ) {
                event.preventDefault();

                event.returnValue = this.confirmLeaveOutMessage;

                return this.confirmLeaveOutMessage;
            }
        });

        /**
         * @private
         * @type {Map<Object, true>}
         */
        this._leaveOutMap = new Map();

        /**
         * @private
         * @type {Map<Object, true>}
         */
        this._windowLeaveOutMap = new Map();
		logger.info(`<<< Exiting initialize(options=${options})`);
    }

    /**
     * Get a current URL.
     *
     * @returns {string}
     */
    getCurrentUrl() {
		logger.info('>>> Entering getCurrentUrl()');
		logger.info('<<< Exiting getCurrentUrl()');
        return '#' + Backbone.history.fragment;
    }

    /**
     * Whether there's any confirm-leave-out.
     *
     * @since 9.1.0
     * @return {boolean}
     */
    hasConfirmLeaveOut() {
		logger.info('>>> Entering hasConfirmLeaveOut()');
		logger.info('<<< Exiting hasConfirmLeaveOut()');
        return this.confirmLeaveOut || this._leaveOutMap.size || this._windowLeaveOutMap.size;
    }

    /**
     * Refer an object (usually a view). Page won't be possible to close or change if there's at least one object.
     *
     * @param {Object} object
     * @since 9.1.0
     * @internal
     */
    addLeaveOutObject(object) {
		logger.info(`>>> Entering addLeaveOutObject(object=${object})`);
        this._leaveOutMap.set(object, true);
		logger.info(`<<< Exiting addLeaveOutObject(object=${object})`);
    }

    /**
     * Un-refer an object.
     *
     * @param {Object} object
     * @since 9.1.0
     * @internal
     */
    removeLeaveOutObject(object) {
		logger.info(`>>> Entering removeLeaveOutObject(object=${object})`);
        this._leaveOutMap.delete(object);
		logger.info(`<<< Exiting removeLeaveOutObject(object=${object})`);
    }

    /**
     * Refer an object (usually a view). Window won't be possible to close if there's at least one object.
     *
     * @param {Object} object
     * @since 9.1.0
     * @internal
     */
    addWindowLeaveOutObject(object) {
		logger.info(`>>> Entering addWindowLeaveOutObject(object=${object})`);
        this._windowLeaveOutMap.set(object, true);
		logger.info(`<<< Exiting addWindowLeaveOutObject(object=${object})`);
    }

    /**
     * Un-refer an object.
     *
     * @param {Object} object
     * @since 9.1.0
     * @internal
     */
    removeWindowLeaveOutObject(object) {
		logger.info(`>>> Entering removeWindowLeaveOutObject(object=${object})`);
        this._windowLeaveOutMap.delete(object);
		logger.info(`<<< Exiting removeWindowLeaveOutObject(object=${object})`);
    }

    /**
     * @callback Router~checkConfirmLeaveOutCallback
     */

    /**
     * Process confirm-leave-out.
     *
     * @param {Router~checkConfirmLeaveOutCallback} callback Proceed if confirmed.
     * @param {Object|null} [context] A context.
     * @param {boolean} [navigateBack] To navigate back if not confirmed.
     */
    checkConfirmLeaveOut(callback, context, navigateBack) {
		logger.info(`>>> Entering checkConfirmLeaveOut(callback=${callback},context=${context},navigateBack=${navigateBack})`);
        if (this.confirmLeaveOutDisplayed) {
            this.navigateBack({trigger: false});

            this.confirmLeaveOutCanceled = true;

			logger.debug(`checkConfirmLeaveOut(callback=${callback},context=${context},navigateBack=${navigateBack}): this.confirmLeaveOutCanceled → ${this.confirmLeaveOutCanceled}`);
            return;
        }

        context = context || this;

        if (this.confirmLeaveOut || this._leaveOutMap.size) {
            this.confirmLeaveOutDisplayed = true;
            this.confirmLeaveOutCanceled = false;

            Ui.confirm(
                this.confirmLeaveOutMessage,
                {
                    confirmText: this.confirmLeaveOutConfirmText,
                    cancelText: this.confirmLeaveOutCancelText,
                    backdrop: true,
                    cancelCallback: () => {
                        this.confirmLeaveOutDisplayed = false;
						logger.debug(`checkConfirmLeaveOut(callback=${callback},context=${context},navigateBack=${navigateBack}): this.confirmLeaveOutDisplayed → ${this.confirmLeaveOutDisplayed}`);

                        if (navigateBack) {
                            this.navigateBack({trigger: false});
                        }
                    },
                },
                () => {
                    this.confirmLeaveOutDisplayed = false;
                    this.confirmLeaveOut = false;

                    this._leaveOutMap.clear();
					logger.debug(`checkConfirmLeaveOut(callback=${callback},context=${context},navigateBack=${navigateBack}): this.confirmLeaveOut → ${this.confirmLeaveOut}`);

                    if (!this.confirmLeaveOutCanceled) {
                        callback.call(context);
                    }
                }
            );

            return;
        }

        callback.call(context);
		logger.info(`<<< Exiting checkConfirmLeaveOut(callback=${callback},context=${context},navigateBack=${navigateBack})`);
    }

    /**
     * @private
     */
    route(route, name) {
		logger.info(`>>> Entering route(route=${route},name=${name})`);
        const routeOriginal = route;

        if (!_.isRegExp(route)) {
            route = this._routeToRegExp(route);
        }

        let callback;

        callback = this['_' + name];

        const router = this;
		logger.debug(`route(route=${route},name=${name}): callback → ${callback}`);

        Backbone.history.route(route, fragment => {
            const args = router._extractParameters(route, fragment);
			logger.debug(`route(route=${route},name=${name}): args → ${args}`);

            const options = {};

            if (name === 'defaultRoute') {
                const keyList = [];

                routeOriginal.split('/').forEach(key => {
                    if (key && key.indexOf(':') === 0) {
                        keyList.push(key.substr(1));
                    }
                });

                keyList.forEach((key, i) => {
                    options[key] = args[i];
                });
            }

            router.execute(callback, args, name, routeOriginal, options);
            router.trigger.apply(router, ['route:' + name].concat(args));
            router.trigger('route', name, args);

            Backbone.history.trigger('route', router, name, args);
        });

		logger.info(`<<< Exiting route(route=${route},name=${name})`);
        return this;
    }

    /**
     * @private
     */
    execute(callback, args, name, routeOriginal, options) {
		logger.info(`>>> Entering execute(callback=${callback},args=${args},name=${name},routeOriginal=${routeOriginal},options=${options})`);
        this.checkConfirmLeaveOut(() => {
            if (name === 'defaultRoute') {
                this._defaultRoute(this.routeParams[routeOriginal], options);

                return;
            }

            if (callback) {
                callback.apply(this, args);
            }
        }, null, true);
		logger.info(`<<< Exiting execute(callback=${callback},args=${args},name=${name},routeOriginal=${routeOriginal},options=${options})`);
    }

    /**
     * Navigate.
     *
     * @param {string} fragment An URL fragment.
     * @param {{
     *     trigger?: boolean,
     *     replace?: boolean,
     *     isReturn?: boolean,
     * }} [options] Options.
     */
    navigate(fragment, options = {}) {
		logger.info(`>>> Entering navigate(fragment=${fragment},options=${options})`);
        if (!options.trigger) {
            this.history.push(fragment);
        }

        if (options.isReturn) {
            this._isReturn = true;
        }

		logger.debug(`navigate(fragment=${fragment},options=${options}): this._isReturn → ${this._isReturn}`);
        Backbone.history.navigate(fragment, options);

        return this;
    }

    /**
     * Navigate back.
     *
     * @param {Object} [options] Options: trigger, replace.
     */
    navigateBack(options) {
		logger.info(`>>> Entering navigateBack(options=${options})`);
        let url;

        url = this.history.length > 1 ?
            this.history[this.history.length - 2] :
            this.history[0];

        this.navigate(url, options);
		logger.info(`<<< Exiting navigateBack(options=${options})`);
    }

    /**
     * @private
     */
    _parseOptionsParams(string) {
		logger.info(`>>> Entering _parseOptionsParams(string=${string})`);
        if (!string) {
            return {};
        }

        if (string.indexOf('&') === -1 && string.indexOf('=') === -1) {
            return {[string]: true};
        }

        const options = {};

        if (typeof string !== 'undefined') {
            string.split('&').forEach(item => {
                const p = item.split('=');
				logger.debug(`_parseOptionsParams(string=${string}): p → ${p}`);

                options[p[0]] = true;

                if (p.length > 1) {
                    options[p[0]] = decodeURIComponent(p[1]);
                }
            });
        }

		logger.info(`<<< Exiting _parseOptionsParams(string=${string})`);
        return options;
    }

    /**
     * @private
     */
    _defaultRoute(params, options) {
		logger.info(`>>> Entering _defaultRoute(params=${params},options=${options})`);
        const controller = params.controller || options.controller;
        const action = params.action || options.action;

        this.dispatch(controller, action, options);
		logger.info(`<<< Exiting _defaultRoute(params=${params},options=${options})`);
    }

    /**
     * @private
     */
    _record(controller, action, id, options) {
		logger.info(`>>> Entering _record(controller=${controller},action=${action},id=${id},options=${options})`);
        options = this._parseOptionsParams(options);

		logger.debug(`_record(controller=${controller},action=${action},id=${id},options=${options}): options → ${options}`);
        options.id = id;
		logger.debug(`_record(controller=${controller},action=${action},id=${id},options=${options}): options.id → ${options.id}`);

        this.dispatch(controller, action, options);
		logger.info(`<<< Exiting _record(controller=${controller},action=${action},id=${id},options=${options})`);
    }

    // noinspection JSUnusedGlobalSymbols
    /**
     * @private
     */
    _view(controller, id, options) {
		logger.info(`>>> Entering _view(controller=${controller},id=${id},options=${options})`);
        this._record(controller, 'view', id, options);
		logger.info(`<<< Exiting _view(controller=${controller},id=${id},options=${options})`);
    }

    // noinspection JSUnusedGlobalSymbols
    /**
     * @private
     */
    _edit(controller, id, options) {
		logger.info(`>>> Entering _edit(controller=${controller},id=${id},options=${options})`);
        this._record(controller, 'edit', id, options);
		logger.info(`<<< Exiting _edit(controller=${controller},id=${id},options=${options})`);
    }

    // noinspection JSUnusedGlobalSymbols
    /**
     * @private
     */
    _related(controller, id, link, options) {
		logger.info(`>>> Entering _related(controller=${controller},id=${id},link=${link},options=${options})`);
        options = this._parseOptionsParams(options);

		logger.debug(`_related(controller=${controller},id=${id},link=${link},options=${options}): options → ${options}`);
		logger.debug(`_related(controller=${controller},id=${id},link=${link},options=${options}): options.link → ${options.link}`);
        options.id = id;
		logger.debug(`_related(controller=${controller},id=${id},link=${link},options=${options}): options.id → ${options.id}`);
        options.link = link;

        this.dispatch(controller, 'related', options);
		logger.info(`<<< Exiting _related(controller=${controller},id=${id},link=${link},options=${options})`);
    }

    // noinspection JSUnusedGlobalSymbols
    /**
     * @private
     */
    _create(controller, options) {
		logger.info(`>>> Entering _create(controller=${controller},options=${options})`);
        this._record(controller, 'create', null, options);
		logger.info(`<<< Exiting _create(controller=${controller},options=${options})`);
    }

    // noinspection JSUnusedGlobalSymbols
    /**
     * @private
     */
    _action(controller, action, options) {
		logger.info(`>>> Entering _action(controller=${controller},action=${action},options=${options})`);
        this.dispatch(controller, action, this._parseOptionsParams(options));
		logger.info(`<<< Exiting _action(controller=${controller},action=${action},options=${options})`);
    }

    // noinspection JSUnusedGlobalSymbols
    /**
     * @private
     */
    _defaultAction(controller) {
		logger.info(`>>> Entering _defaultAction(controller=${controller})`);
        this.dispatch(controller, null);
		logger.info(`<<< Exiting _defaultAction(controller=${controller})`);
    }

    // noinspection JSUnusedGlobalSymbols
    /**
     * @private
     */
    _home() {
		logger.info('>>> Entering _home()');
        this.dispatch('Home', null);
		logger.info('<<< Exiting _home()');
    }

    // noinspection JSUnusedGlobalSymbols
    /**
     * @private
     */
    _clearCache() {
		logger.info('>>> Entering _clearCache()');
        this.dispatch(null, 'clearCache');
		logger.info('<<< Exiting _clearCache()');
    }

    /**
     * Process `logout` route.
     */
    logout() {
		logger.info('>>> Entering logout()');
        this.dispatch(null, 'logout');

        this.navigate('', {trigger: false});
		logger.info('<<< Exiting logout()');
    }

    /**
     * Dispatch a controller action.
     *
     * @param {string|null} [controller] A controller.
     * @param {string|null} [action] An action.
     * @param {Object} [options] Options.
     * @fires Router#routed
     */
    dispatch(controller, action, options) {
		logger.info(`>>> Entering dispatch(controller=${controller},action=${action},options=${options})`);
        if (this._isReturn) {
            options = {...options};
            options.isReturn = true;
			logger.debug(`dispatch(controller=${controller},action=${action},options=${options}): options.isReturn → ${options.isReturn}`);

            this._isReturn = false;
        }

		logger.debug(`dispatch(controller=${controller},action=${action},options=${options}): this._isReturn → ${this._isReturn}`);
        const o = {
            controller: controller,
            action: action,
            options: options,
        };

		logger.debug(`dispatch(controller=${controller},action=${action},options=${options}): o.controllerClassName → ${o.controllerClassName}`);
        if (controller && /[a-z]/.test(controller[0])) {
            o.controllerClassName = controller;
            delete o.controller;
        }

        this._last = o;

		logger.debug(`dispatch(controller=${controller},action=${action},options=${options}): this._last → ${this._last}`);
        this.trigger('routed', o);
		logger.info(`<<< Exiting dispatch(controller=${controller},action=${action},options=${options})`);
    }

    /**
     * Get the last route data.
     *
     * @returns {Object}
     */
    getLast() {
		logger.info('>>> Entering getLast()');
		logger.info('<<< Exiting getLast()');
        return this._last;
    }
}

Object.assign(Router.prototype, Events);

function isIOS9UIWebView() {
	logger.info('>>> Entering isIOS9UIWebView()');
    const userAgent = window.navigator.userAgent;

	logger.info('<<< Exiting isIOS9UIWebView()');
    return /(iPhone|iPad|iPod).* OS 9_\d/.test(userAgent) && !/Version\/9\./.test(userAgent);
}

// Fixes issue that navigate with {trigger: false} fired
// route change if there's a whitespace character.
Backbone.history.getHash = function (window) {
	logger.info(`>>> Entering getHash(window=${window})`);
    const match = (window || this).location.href.match(/#(.*)$/);

	logger.debug(`getHash(window=${window}): match → ${match}`);
	logger.info(`<<< Exiting getHash(window=${window})`);
    return match ? this.decodeFragment(match[1]) : '';
};

// Override `backbone.history.loadUrl()` and `backbone.history.navigate()`
// to fix the navigation issue (`location.hash` not changed immediately) on iOS9.
if (isIOS9UIWebView()) {
    Backbone.history.loadUrl = function (fragment, oldHash) {
        fragment = this.fragment = this.getFragment(fragment);

        return _.any(this.handlers, function (handler) {
            if (handler.route.test(fragment)) {
                function runCallback() {
                    handler.callback(fragment);
					logger.info('>>> Entering runCallback()');
                }

                function wait() {
					logger.info('>>> Entering wait()');
                    if (oldHash === location.hash) {
                        window.setTimeout(wait, 50);
                    } else {
                        runCallback();
						logger.info('<<< Exiting wait()');
                    }
                }

                wait();

                return true;
            }
        });
    };

    Backbone.history.navigate = function (fragment, options) {
        const pathStripper = /#.*$/;

        if (!Backbone.History.started) {
            return false;
        }

        if (!options || options === true) {
            options = {
                trigger: !!options
            };
        }

        let url = this.root + '#' + (fragment = this.getFragment(fragment || ''));

        fragment = fragment.replace(pathStripper, '');

        if (this.fragment === fragment) {
            return;
        }

        this.fragment = fragment;

        if (fragment === '' && url !== '/') {
            url = url.slice(0, -1);
        }

        const oldHash = location.hash;

        if (this._hasPushState) {
            this.history[options.replace ? 'replaceState' : 'pushState']({}, document.title, url);
        } else if (this._wantsHashChange) {
            this._updateHash(this.location, fragment, options.replace);

            if (
                this.iframe &&
                (fragment !== this.getFragment(this.getHash(this.iframe)))
            ) {
                if (!options.replace) {
                    this.iframe.document.open().close();
                }

                this._updateHash(this.iframe.location, fragment, options.replace);
            }
        } else {
            return this.location.assign(url);
        }

        if (options.trigger) {
            return this.loadUrl(fragment, oldHash);
        }
    };
}
