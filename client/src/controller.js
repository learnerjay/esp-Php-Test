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

/** @module controller */

import Exceptions from 'exceptions';
import {Events, View as BullView} from 'bullbone';
import {inject} from 'di';
import ModalBarProvider from 'helpers/site/modal-bar-provider';
const logger = console;

/**
 * @callback module:controller~viewCallback
 * @param {import('view')} view A view.
 */

/**
 * @callback module:controller~masterViewCallback
 * @param {module:views/site/master} view A master view.
 */


/**
 * A controller. To be extended.
 *
 * @mixes Events
 */
class Controller {

    /**
     * @internal
     * @param {Object.<string, *>} params
     * @param {Object} injections
     */
    constructor(params, injections) {
		logger.info(`>>> Entering constructor(params=${params},injections=${injections})`);
		logger.debug(`constructor(params=${params},injections=${injections}): this.collectionFactory → ${this.collectionFactory}`);
		logger.debug(`constructor(params=${params},injections=${injections}): this._user → ${this._user}`);
		logger.debug(`constructor(params=${params},injections=${injections}): this._settings → ${this._settings}`);
		logger.debug(`constructor(params=${params},injections=${injections}): this.viewFactory → ${this.viewFactory}`);
		logger.debug(`constructor(params=${params},injections=${injections}): this.modelFactory → ${this.modelFactory}`);
		logger.debug(`constructor(params=${params},injections=${injections}): this._acl → ${this._acl}`);
		logger.debug(`constructor(params=${params},injections=${injections}): this._preferences → ${this._preferences}`);
		logger.debug(`constructor(params=${params},injections=${injections}): this.baseController → ${this.baseController}`);
		logger.debug(`constructor(params=${params},injections=${injections}): this._cache → ${this._cache}`);
		logger.debug(`constructor(params=${params},injections=${injections}): this._router → ${this._router}`);
        this.params = params || {};
		logger.debug(`constructor(params=${params},injections=${injections}): this.params → ${this.params}`);

        /** @type {module:controllers/base} */
        this.baseController = injections.baseController;
        this.viewFactory = injections.viewFactory;
        /** @type {import('model-factory').default} */
        this.modelFactory = injections.modelFactory;
        /** @type {import('collection-factory').default} */
        this.collectionFactory = injections.collectionFactory;

        this._settings = injections.settings || null;
		logger.info(`<<< Exiting constructor(params=${params},injections=${injections})`);
        this._user = injections.user || null;
        this._preferences = injections.preferences || null;
        this._acl = injections.acl || null;
        this._cache = injections.cache || null;
        this._router = injections.router || null;
        this._storage = injections.storage || null;
        this._metadata = injections.metadata || null;
        this._dateTime = injections.dateTime || null;
        this._broadcastChannel = injections.broadcastChannel || null;

        this.setMasterRendered(false);
    }

    /**
     * A default action.
     *
     * @type {string}
     */
    defaultAction = 'index'

    /**
     * A name.
     *
     * @type {string|null}
     */
    name = null

    /**
     * Params.
     *
     * @type {Object}
     * @private
     */
    params = null

    /**
     * A view factory.
     *
     * @type {import('bullbone').Factory}
     * @protected
     */
    viewFactory = null

    /**
     * A model factory.
     *
     * @type {module:model-factory}
     * @protected
     */
    modelFactory = null

    /**
     * A body view.
     *
     * @public
     * @type {string|null}
     */
    masterView = null

    /**
     * @private
     * @type {ModalBarProvider}
     */
    @inject(ModalBarProvider)
    modalBarProvider

    /**
     * Set the router.
     *
     * @internal
     * @param {import(router).default} router
     */
    setRouter(router) {
		logger.info(`>>> Entering setRouter(router=${router})`);
        this._router = router;

        this.trigger('router-set', router);
		logger.debug(`setRouter(router=${router}): this._router → ${this._router}`);
    }

    /**
     * @protected
     * @returns {module:models/settings}
     */
    getConfig() {
		logger.info('>>> Entering getConfig()');
		logger.info('<<< Exiting getConfig()');
        return this._settings;
    }

    /**
     * @protected
     * @returns {module:models/user}
     */
    getUser() {
		logger.info('>>> Entering getUser()');
		logger.info('<<< Exiting getUser()');
        return this._user;
    }

    /**
     * @protected
     * @returns {module:models/preferences}
     */
    getPreferences() {
		logger.info('>>> Entering getPreferences()');
		logger.info('<<< Exiting getPreferences()');
        return this._preferences;
    }

    /**
     * @protected
     * @returns {module:acl-manager}
     */
    getAcl() {
		logger.info('>>> Entering getAcl()');
		logger.info('<<< Exiting getAcl()');
        return this._acl;
    }

    /**
     * @protected
     * @returns {module:cache}
     */
    getCache() {
		logger.info('>>> Entering getCache()');
		logger.info('<<< Exiting getCache()');
        return this._cache;
    }

    /**
     * @protected
     * @returns {import('router').default}
     */
    getRouter() {
		logger.info('>>> Entering getRouter()');
		logger.info('<<< Exiting getRouter()');
        return this._router;
    }

    /**
     * @protected
     * @returns {module:storage}
     */
    getStorage() {
		logger.info('>>> Entering getStorage()');
		logger.info('<<< Exiting getStorage()');
        return this._storage;
    }

    /**
     * @protected
     * @returns {module:metadata}
     */
    getMetadata() {
		logger.info('>>> Entering getMetadata()');
		logger.info('<<< Exiting getMetadata()');
        return this._metadata;
    }

    /**
     * @protected
     * @returns {module:date-time}
     */
    getDateTime() {
		logger.info('>>> Entering getDateTime()');
		logger.info('<<< Exiting getDateTime()');
        return this._dateTime;
    }

    /**
     * Get a parameter of all controllers.
     *
     * @param {string} key A key.
     * @return {*} Null if a key doesn't exist.
     */
    get(key) {
		logger.info(`>>> Entering get(key=${key})`);
        if (key in this.params) {
            return this.params[key];
        }

		logger.info(`<<< Exiting get(key=${key})`);
        return null;
    }

    /**
     * Set a parameter for all controllers.
     *
     * @param {string} key A name of a view.
     * @param {*} value
     */
    set(key, value) {
		logger.info(`>>> Entering set(key=${key},value=${value})`);
        this.params[key] = value;
		logger.info(`<<< Exiting set(key=${key},value=${value})`);
    }

    /**
     * Unset a parameter.
     *
     * @param {string} key A key.
     */
    unset(key) {
		logger.info(`>>> Entering unset(key=${key})`);
        delete this.params[key];
		logger.info(`<<< Exiting unset(key=${key})`);
    }

    /**
     * Has a parameter.
     *
     * @param {string} key A key.
     * @returns {boolean}
     */
    has(key) {
		logger.info(`>>> Entering has(key=${key})`);
		logger.info(`<<< Exiting has(key=${key})`);
        return key in this.params;
    }

    /**
     * @param {string} key
     * @param {string} [name]
     * @return {string}
     * @private
     */
    _composeScrollKey(key, name) {
		logger.info(`>>> Entering _composeScrollKey(key=${key},name=${name})`);
        name = name || this.name;

		logger.debug(`_composeScrollKey(key=${key},name=${name}): name → ${name}`);
		logger.info(`<<< Exiting _composeScrollKey(key=${key},name=${name})`);
        return `scrollTop-${name}-${key}`;
    }

    /**
     * @param {string} key
     * @return {string}
     * @private
     */
    _composeMainViewKey(key) {
		logger.info(`>>> Entering _composeMainViewKey(key=${key})`);
		logger.info(`<<< Exiting _composeMainViewKey(key=${key})`);
        return `mainView-${this.name}-${key}`;
    }

    /**
     * Get a stored main view.
     *
     * @param {string} key A key.
     * @returns {import('view').default|null}
     */
    getStoredMainView(key) {
		logger.info(`>>> Entering getStoredMainView(key=${key})`);
		logger.info(`<<< Exiting getStoredMainView(key=${key})`);
        return this.get(this._composeMainViewKey(key));
    }

    /**
     * Has a stored main view.
     * @param {string} key
     * @returns {boolean}
     */
    hasStoredMainView(key) {
		logger.info(`>>> Entering hasStoredMainView(key=${key})`);
		logger.info(`<<< Exiting hasStoredMainView(key=${key})`);
        return this.has(this._composeMainViewKey(key));
    }

    /**
     * Clear a stored main view.
     * @param {string} key
     */
    clearStoredMainView(key) {
		logger.info(`>>> Entering clearStoredMainView(key=${key})`);
        const view = this.getStoredMainView(key);

		logger.debug(`clearStoredMainView(key=${key}): view → ${view}`);
        if (view) {
            view.remove(true);
        }

        this.unset(this._composeScrollKey(key));
        this.unset(this._composeMainViewKey(key));
		logger.info(`<<< Exiting clearStoredMainView(key=${key})`);
    }

    /**
     * Store a main view.
     *
     * @param {string} key A key.
     * @param {import('view').default} view A view.
     */
    storeMainView(key, view) {
		logger.info(`>>> Entering storeMainView(key=${key},view=${view})`);
        this.set(this._composeMainViewKey(key), view);

        this.listenTo(view, 'remove', (o) => {
            o = o || {};

            if (o.ignoreCleaning) {
                return;
            }

            this.stopListening(view, 'remove');

            this.clearStoredMainView(key);
        });
		logger.info(`<<< Exiting storeMainView(key=${key},view=${view})`);
    }

    /**
     * Check access to an action.
     *
     * @param {string} action An action.
     * @returns {boolean}
     */
    checkAccess(action) {
		logger.info(`>>> Entering checkAccess(action=${action})`);
		logger.info(`<<< Exiting checkAccess(action=${action})`);
        return true;
    }

    /**
     * Process access check to the controller.
     */
    handleAccessGlobal() {
		logger.info('>>> Entering handleAccessGlobal()');
        if (!this.checkAccessGlobal()) {
			logger.info('<<< Exiting handleAccessGlobal()');
            throw new Exceptions.AccessDenied("Denied access to '" + this.name + "'");
        }
    }

    /**
     * Check access to the controller.
     *
     * @returns {boolean}
     */
    checkAccessGlobal() {
		logger.info('>>> Entering checkAccessGlobal()');
		logger.info('<<< Exiting checkAccessGlobal()');
        return true;
    }

    /**
     * Check access to an action. Throwing an exception.
     *
     * @param {string} action An action.
     */
    handleCheckAccess(action) {
		logger.info(`>>> Entering handleCheckAccess(action=${action})`);
        if (this.checkAccess(action)) {
            return;
        }

        const msg = action ?
            "Denied access to action '" + this.name + "#" + action + "'" :
            "Denied access to scope '" + this.name + "'";

		logger.info(`<<< Exiting handleCheckAccess(action=${action})`);
        throw new Exceptions.AccessDenied(msg);
    }

    /**
     * Process an action.
     *
     * @param {string} action
     * @param {Object} options
     */
    doAction(action, options) {
		logger.info(`>>> Entering doAction(action=${action},options=${options})`);
        this.handleAccessGlobal();

        action = action || this.defaultAction;

        const method = 'action' + Espo.Utils.upperCaseFirst(action);
		logger.debug(`doAction(action=${action},options=${options}): method → ${method}`);

        if (!(method in this)) {
            throw new Exceptions.NotFound("Action '" + this.name + "#" + action + "' is not found");
        }

        const preMethod = 'before' + Espo.Utils.upperCaseFirst(action);
		logger.debug(`doAction(action=${action},options=${options}): preMethod → ${preMethod}`);
        const postMethod = 'after' + Espo.Utils.upperCaseFirst(action);
		logger.debug(`doAction(action=${action},options=${options}): postMethod → ${postMethod}`);

        if (preMethod in this) {
            this[preMethod].call(this, options || {});
        }

        this[method].call(this, options || {});

        if (postMethod in this) {
            this[postMethod].call(this, options || {});
			logger.info(`<<< Exiting doAction(action=${action},options=${options})`);
        }
    }

    /**
     * Serve a master view. Render if not already rendered.
     *
     * @param {module:controller~masterViewCallback} callback A callback with a created master view.
     * @private
     */
    master(callback) {
		logger.info(`>>> Entering master(callback=${callback})`);
        const entireView = this.getEntireView();

		logger.debug(`master(callback=${callback}): entireView → ${entireView}`);
        if (entireView) {
            entireView.remove();

            this.setEntireView(null);
        }

        const masterView = this.getMasterView();
		logger.debug(`master(callback=${callback}): masterView → ${masterView}`);

        if (masterView) {
            callback.call(this, masterView);

            return;
        }

        const viewName = this.masterView || 'views/site/master';
		logger.debug(`master(callback=${callback}): viewName → ${viewName}`);

        this.viewFactory.create(viewName, {fullSelector: 'body'},
            async /** import('views/site/master').default */masterView => {
                this.setMasterView(masterView);

                if (this.isMasterRendered()) {
                    callback.call(this, masterView);

                    return;
                }

                this.modalBarProvider.set(masterView.collapsedModalBarView || null)

                await masterView.render();

                this.setMasterRendered(true);

                callback.call(this, masterView);
		logger.info(`<<< Exiting master(callback=${callback})`);
            });
    }

    /**
     * @private
     * @return {import('view').default|null}
     */
    getEntireView() {
		logger.info('>>> Entering getEntireView()');
		logger.info('<<< Exiting getEntireView()');
        return this.get('entire');
    }

    /**
     * @private
     * @param {import('view').default|null} view
     */
    setEntireView(view) {
		logger.info(`>>> Entering setEntireView(view=${view})`);
        this.set('entire', view);
		logger.info(`<<< Exiting setEntireView(view=${view})`);
    }

    /**
     * @private
     * @return {import('views/site/master').default|null}
     */
    getMasterView() {
		logger.info('>>> Entering getMasterView()');
		logger.info('<<< Exiting getMasterView()');
        return this.get('master');
    }

    /**
     * @private
     * @param {import('views/site/master').default|null} view
     */
    setMasterView(view) {
		logger.info(`>>> Entering setMasterView(view=${view})`);
        if (!view) {
            this.modalBarProvider.set(null);
        }

        this.set('master', view);
		logger.info(`<<< Exiting setMasterView(view=${view})`);
    }

    /**
     * @private
     * @param {boolean} value
     */
    setMasterRendered(value) {
		logger.info(`>>> Entering setMasterRendered(value=${value})`);
        this.set('masterRendered', value);
		logger.info(`<<< Exiting setMasterRendered(value=${value})`);
    }

    /**
     * @private
     * @return {boolean}
     */
    isMasterRendered() {
		logger.info('>>> Entering isMasterRendered()');
		logger.info('<<< Exiting isMasterRendered()');
        return !!this.get('masterRendered');
    }

    /**
     * @param {import('views/site/master').default} masterView
     * @private
     */
    _unchainMainView(masterView) {
		logger.info(`>>> Entering _unchainMainView(masterView=${masterView})`);
        if (
            !masterView.currentViewKey /*||
            !this.hasStoredMainView(masterView.currentViewKey)*/
        ) {
            return;
        }

        const currentMainView = masterView.getMainView();
		logger.debug(`_unchainMainView(masterView=${masterView}): currentMainView → ${currentMainView}`);

        if (!currentMainView) {
            return;
        }

        currentMainView.propagateEvent('remove', {ignoreCleaning: true});
        masterView.unchainView('main');
		logger.info(`<<< Exiting _unchainMainView(masterView=${masterView})`);
    }

    /**
     * @typedef {Object} module:controller~mainParams
     * @property {boolean} [useStored] Use a stored view if available.
     * @property {string} [key] A stored view key.
     */

    /**
     * Create a main view in the master container and render it.
     *
     * @param {string|import('view').default} [view] A view name or view instance.
     * @param {Object.<string, *>} [options] Options for a view.
     * @param {module:controller~viewCallback} [callback] A callback with a created view.
     * @param {module:controller~mainParams} [params] Parameters.
     */
    main(view, options, callback, params = {}) {
		logger.info(`>>> Entering main(view=${view},options=${options},callback=${callback},params=${params})`);
        const dto = {
            isCanceled: false,
            key: params.key,
            useStored: params.useStored,
            callback: callback,
        };

		logger.debug(`main(view=${view},options=${options},callback=${callback},params=${params}): dto.isSet → ${dto.isSet}`);
        const selector = '#main';
		logger.debug(`main(view=${view},options=${options},callback=${callback},params=${params}): selector → ${selector}`);

        const useStored = params.useStored || false;
        const key = params.key;
		logger.warn(`main(view=${view},options=${options},callback=${callback},params=${params}): key → ${key}`);

        this.listenToOnce(this.baseController, 'action', () => dto.isCanceled = true);

        const mainView = view && typeof view === 'object' ?
            view : undefined;

        const viewName = !mainView ?
            (view || 'views/base') : undefined;

        this.master(async masterView => {
            if (dto.isCanceled) {
                return;
            }

            options = options || {};
            options.fullSelector = selector;
			logger.debug(`main(view=${view},options=${options},callback=${callback},params=${params}): options.fullSelector → ${options.fullSelector}`);

            if (useStored && this.hasStoredMainView(key)) {
                const mainView = this.getStoredMainView(key);
				logger.debug(`main(view=${view},options=${options},callback=${callback},params=${params}): mainView → ${mainView}`);

                let isActual = true;

                if (
                    mainView &&
                    ('isActualForReuse' in mainView) &&
                    typeof mainView.isActualForReuse === 'function'
                ) {
                    isActual = mainView.isActualForReuse();
					logger.debug(`main(view=${view},options=${options},callback=${callback},params=${params}): isActual → ${isActual}`);
                }

                const lastUrl = (mainView && 'lastUrl' in mainView) ? mainView.lastUrl : null;

                if (
                    isActual &&
                    (!lastUrl || lastUrl === this.getRouter().getCurrentUrl())
                ) {
					logger.debug(`main(view=${view},options=${options},callback=${callback},params=${params}): lastUrl → ${lastUrl}`);
                    this._processMain(mainView, masterView, dto);

                    if (
                        'setupReuse' in mainView &&
                        typeof mainView.setupReuse === 'function'
                    ) {
                        mainView.setupReuse(options.params || {});
                    }

                    return;
                }

                this.clearStoredMainView(key);
            }

            if (mainView) {
                this._unchainMainView(masterView);

                await masterView.assignView('main', mainView, selector)

                dto.isSet = true;

                this._processMain(view, masterView, dto);

                return;
            }

            this.viewFactory.create(viewName, options, view => {
                this._processMain(view, masterView, dto);
            });
        });
    }

    /**
     * @param {import('view').default} mainView
     * @param {import('views/site/master').default} masterView
     * @param {{
     *     isCanceled: boolean,
     *     key?: string,
     *     useStored?: boolean,
     *     callback?: module:controller~viewCallback,
     *     isSet?: boolean,
     * }} dto Data.
     * @private
     */
    _processMain(mainView, masterView, dto) {
		logger.info(`>>> Entering _processMain(mainView=${mainView},masterView=${masterView},dto=${dto})`);
        if (dto.isCanceled) {
            return;
        }

        const key = dto.key;
		logger.warn(`_processMain(mainView=${mainView},masterView=${masterView},dto=${dto}): key → ${key}`);

        if (key) {
            this.storeMainView(key, mainView);
        }

		logger.debug(`_processMain(mainView=${mainView},masterView=${masterView},dto=${dto}): dto.isCanceled → ${dto.isCanceled}`);
        const onAction = () => {
			logger.info('>>> Entering onAction()');
            mainView.cancelRender();
            dto.isCanceled = true;
			logger.info('<<< Exiting onAction()');
        };

        mainView.listenToOnce(this.baseController, 'action', onAction);

        if (masterView.currentViewKey) {
            const scrollKey = this._composeScrollKey(masterView.currentViewKey, masterView.currentName);

            this.set(scrollKey, window.scrollY);

            if (!dto.isSet) {
                this._unchainMainView(masterView);
            }
        }

        masterView.currentViewKey = key;
		logger.debug(`_processMain(mainView=${mainView},masterView=${masterView},dto=${dto}): masterView.currentViewKey → ${masterView.currentViewKey}`);
        masterView.currentName = this.name;
		logger.debug(`_processMain(mainView=${mainView},masterView=${masterView},dto=${dto}): masterView.currentName → ${masterView.currentName}`);

        if (!dto.isSet) {
            masterView.setView('main', mainView);
        }

        const afterRender = () => {
			logger.info('>>> Entering afterRender()');
            setTimeout(() => mainView.stopListening(this.baseController, 'action', onAction), 500);

            mainView.updatePageTitle();

            const scrollKey = this._composeScrollKey(key);
			logger.debug(`afterRender(): scrollKey → ${scrollKey}`);

            if (dto.useStored && this.has(scrollKey)) {
                window.scrollTo({top: this.get(scrollKey)})

                return;
            }

            window.scrollTo({top: 0})
			logger.info('<<< Exiting afterRender()');
        };

        if (dto.callback) {
            this.listenToOnce(mainView, 'after:render', afterRender);

            dto.callback.call(this, mainView);

            return;
        }

        mainView.render()
            .then(afterRender);
			logger.info(`<<< Exiting _processMain(mainView=${mainView},masterView=${masterView},dto=${dto})`);
    }

    /**
     * Show a loading notify-message.
     */
    showLoadingNotification() {
		logger.info('>>> Entering showLoadingNotification()');
        const master = this.getMasterView();

        if (!master) {
            return;
        }

        master.showLoadingNotification();
		logger.info('<<< Exiting showLoadingNotification()');
    }

    /**
     * Hide a loading notify-message.
     */
    hideLoadingNotification() {
		logger.info('>>> Entering hideLoadingNotification()');
        const master = this.getMasterView();

        if (!master) {
            return;
        }

        master.hideLoadingNotification();
		logger.info('<<< Exiting hideLoadingNotification()');
    }

    /**
     * Create a view in the BODY element. Use for rendering separate pages without the default navbar and footer.
     * If a callback is not passed, the view will be automatically rendered.
     *
     * @param {string|import('view').default} view A view name or view instance.
     * @param {Object.<string, *>} [options] Options for a view.
     * @param {module:controller~viewCallback} [callback] A callback with a created view.
     */
    entire(view, options, callback) {
		logger.info(`>>> Entering entire(view=${view},options=${options},callback=${callback})`);
        const masterView = this.getMasterView();

		logger.debug(`entire(view=${view},options=${options},callback=${callback}): masterView → ${masterView}`);
        if (masterView) {
            masterView.remove();
        }

        this.setMasterView(null);
        this.setMasterRendered(false);

        if (typeof view === 'object') {
            view.setElement('body');

            this.viewFactory.prepare(view, () => {
                if (!callback) {
                    view.render();

                    return;
                }

                callback(view);
            });

            return;
        }

        options = options || {};
        options.fullSelector = 'body';
		logger.debug(`entire(view=${view},options=${options},callback=${callback}): options.fullSelector → ${options.fullSelector}`);

        this.viewFactory.create(view, options, view => {
            this.setEntireView(view);

            if (!callback) {
                view.render();

                return;
            }

            callback(view);
        });
		logger.info(`<<< Exiting entire(view=${view},options=${options},callback=${callback})`);
    }
}

Object.assign(Controller.prototype, Events);

/** For backward compatibility. */
Controller.extend = BullView.extend;

export default Controller;
