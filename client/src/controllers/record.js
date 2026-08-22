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

/** @module controllers/record */

import Controller from 'controller';
import DefaultsPopulator from 'helpers/model/defaults-populator';
const logger = console;

/**
 * A record controller.
 * @template {module:model} TModel
 */
class RecordController extends Controller {

    /** @inheritDoc */
    defaultAction = 'list'

    constructor(params, injections) {
        super(params, injections);
		logger.debug(`>>> Entering constructor(params=${params},injections=${injections})`);

        /**
         * @private
         * @type {Object}
         */
        this.collectionMap = {};
		logger.debug(`constructor(params=${params},injections=${injections}): this.collectionMap → ${this.collectionMap}`);
    }

    /** @inheritDoc */
    checkAccess(action) {
		logger.debug(`>>> Entering checkAccess(action=${action})`);
        if (this.getAcl().check(this.name, action)) {
		logger.debug(`<<< Exiting checkAccess(action=${action})`);
            return true;
        }

        return false;
    }

    /**
     * Get a view name/path.
     *
     * @protected
     * @param {'list'|'detail'|'edit'|'create'|'listRelated'|string} type A type.
     * @returns {string}
     */
    getViewName(type) {
		logger.debug(`>>> Entering getViewName(type=${type})`);
		logger.debug(`<<< Exiting getViewName(type=${type})`);
        return this.getMetadata().get(['clientDefs', this.name, 'views', type]) ||
            'views/' + Espo.Utils.camelCaseToHyphen(type);
    }

    // noinspection JSUnusedGlobalSymbols
    beforeList() {
		logger.debug('>>> Entering beforeList()');
        this.handleCheckAccess('read');
		logger.debug('<<< Exiting beforeList()');
    }

    /**
     * @param {{
     *     isReturn?: boolean,
     *     primaryFilter?: string,
     * } | Record} options
     */
    actionList(options) {
		logger.debug(`>>> Entering actionList(options=${options})`);
        const isReturn = options.isReturn || this.getRouter().backProcessed;

		logger.debug(`actionList(options=${options}): isReturn → ${isReturn}`);
        let key = 'list';
		logger.warn(`actionList(options=${options}): key → ${key}`);

        if (options.primaryFilter) {
            key += 'Filter' + Espo.Utils.upperCaseFirst(options.primaryFilter);
        }

        if (!isReturn && this.getStoredMainView(key)) {
            this.clearStoredMainView(key);
        }

        this.getCollection().then(collection => {
            const mediator = {};

            const abort = () => {
				logger.debug('>>> Entering abort()');
                collection.abortLastFetch();
                mediator.abort = true;
				logger.debug(`actionList(options=${options}): mediator.abort → ${mediator.abort}`);

                Espo.Ui.notify(false);
            };

            this.listenToOnce(this.baseController, 'action', abort);
            this.listenToOnce(collection, 'sync', () => this.stopListening(this.baseController, 'action', abort));

            const viewOptions = {
                scope: this.name,
                collection: collection,
                params: options,
                mediator: mediator,
            };

            const viewName = this.getViewName('list');
			logger.debug(`actionList(options=${options}): viewName → ${viewName}`);

            const params = {
                useStored: isReturn,
                key: key,
            };

            this.main(viewName, viewOptions, null, params);
        });
		logger.debug(`<<< Exiting actionList(options=${options})`);
    }

    beforeView() {
		logger.debug('>>> Entering beforeView()');
        this.handleCheckAccess('read');
		logger.debug('<<< Exiting beforeView()');
    }

    /**
     * @protected
     * @param {{
     *     returnUrl?: string,
     *     returnDispatchParams?: Record,
     * } | Record} options
     * @param {module:model} model
     * @param {string|null} [view]
     */
    createViewView(options, model, view) {
		logger.debug(`>>> Entering createViewView(options=${options},model=${model},view=${view})`);
        view = view || this.getViewName('detail');

        this.main(view, {
            scope: this.name,
            model: model,
            returnUrl: options.returnUrl,
            returnDispatchParams: options.returnDispatchParams,
            params: options,
        });
		logger.debug(`<<< Exiting createViewView(options=${options},model=${model},view=${view})`);
    }

    /**
     * @protected
     * @param {module:model} model
     * @param {Record} options
     */
    prepareModelView(model, options) {}

    // noinspection JSUnusedGlobalSymbols
    /**
     * @param {{
     *     model?: module:model,
     *     id?: string,
     *     isReturn?: boolean,
     *     isAfterCreate?: boolean,
     * } | Record} options
     */
    actionView(options) {
		logger.debug(`>>> Entering actionView(options=${options})`);
        const id = options.id;

		const _start_actionView = Date.now();
		logger.debug(`actionView(options=${options}): id → ${id}`);
        const isReturn = this.getRouter().backProcessed;

		logger.debug(`actionView(options=${options}): isReturn → ${isReturn}`);
        if (isReturn) {
            if (this.lastViewActionOptions && this.lastViewActionOptions.id === id) {
                options = Espo.Utils.clone(this.lastViewActionOptions);

				logger.debug(`actionView(options=${options}): options → ${options}`);
                if (options.model && options.model.get('deleted')) {
                    delete options.model;
                }
            }

            options.isReturn = true;
			logger.debug(`actionView(options=${options}): options.isReturn → ${options.isReturn}`);
        }
        else {
            delete this.lastViewActionOptions;
        }

        this.lastViewActionOptions = options;

		logger.debug(`actionView(options=${options}): this.lastViewActionOptions → ${this.lastViewActionOptions}`);
        const createView = model => {
            this.prepareModelView(model, options);

            this.createViewView.call(this, options, model);
        };

        if ('model' in options) {
            const model = options.model;

            createView(model);

            this.showLoadingNotification();

            model.fetch()
                .then(() => this.hideLoadingNotification())
                .catch(xhr => {
                    if (
                        xhr.status === 403 &&
                        options.isAfterCreate
                    ) {
						logger.error(`Exception in actionView(options=${options}): (no error binding)`);
                        this.hideLoadingNotification();
                        xhr.errorIsHandled = true;
						logger.debug(`actionView(options=${options}): xhr.errorIsHandled → ${xhr.errorIsHandled}`);

                        model.trigger('fetch-forbidden');
                    }
                });

            this.listenToOnce(this.baseController, 'action', () => {
                model.abortLastFetch();
                this.hideLoadingNotification();
            });

            return;
        }

        this.getModel().then(model => {
            model.id = id;
			logger.debug(`actionView(options=${options}): model.id → ${model.id}`);

            this.showLoadingNotification();

            model.fetch({main: true})
                .then(() => {
                    this.hideLoadingNotification();

                    if (model.get('deleted')) {
                        this.listenToOnce(model, 'after:restore-deleted', () => {
                            createView(model);
                        });

                        this.prepareModelView(model, options);
                        this.createViewView(options, model, 'views/deleted-detail');

						logger.info(`actionView(options=${options}): API call took ${Date.now() - _start_actionView} ms`);
                        return;
                    }

                    createView(model);
                });

            this.listenToOnce(this.baseController, 'action', () => {
                model.abortLastFetch();
            });
        });
    }

    // noinspection JSUnusedGlobalSymbols
    beforeCreate() {
		logger.debug('>>> Entering beforeCreate()');
        this.handleCheckAccess('create');
		logger.debug('<<< Exiting beforeCreate()');
    }

    // noinspection JSUnusedLocalSymbols
    /**
     * @protected
     * @param {module:model} model
     * @param {Record} options
     */
    prepareModelCreate(model, options) {
		logger.debug(`>>> Entering prepareModelCreate(model=${model},options=${options})`);
        this.listenToOnce(model, 'before:save', () => {
            const key = 'list';

            const stored = this.getStoredMainView(key);

            if (!stored) {
                return;
            }

            if (!('storeViewAfterCreate' in stored) || !stored.storeViewAfterCreate) {
                this.clearStoredMainView(key);
            }
        });

        this.listenToOnce(model, 'after:save', () => {
            const key = 'list';
			logger.warn(`prepareModelCreate(model=${model},options=${options}): key → ${key}`);

            const stored = this.getStoredMainView(key);
			logger.debug(`prepareModelCreate(model=${model},options=${options}): stored → ${stored}`);

            if (!stored) {
                return;
            }

            if (!('storeViewAfterCreate' in stored) || !stored.storeViewAfterCreate) {
                return;
            }

            if (!('collection' in stored) || !stored.collection) {
                return;
            }

            this.listenToOnce(stored, 'after:render', () => stored.collection.fetch());
        });
		const _start_prepareModelCreate = Date.now();
    }

    /**
     * @param {{
     *     options?: Record,
     *     relate?: import('model').SetRelateItem | import('model').SetRelateItem [],
     *     returnUrl?: string,
     *     returnDispatchParams?: Record,
     *     attributes?: Record,
     * } | Record} [options]
     */
    async create(options = {}) {
		logger.debug(`>>> Entering create(options=${options})`);
        const optionsOptions = options.options || {};

        const model = await this.getModel();
		logger.debug(`create(options=${options}): model → ${model}`);

        if (options.relate) {
            model.setRelate(options.relate);
        }

        const o = {
            scope: this.name,
            model: model,
            returnUrl: options.returnUrl,
            returnDispatchParams: options.returnDispatchParams,
            params: options,
        };

        for (const k in optionsOptions) {
            o[k] = optionsOptions[k];
        }

        await new DefaultsPopulator().populate(model);

        if (options.attributes) {
            model.set(options.attributes);
        }

        this.prepareModelCreate(model, options);

        this.main(this.getViewName('edit'), o);
		logger.debug(`<<< Exiting create(options=${options})`);
    }

    /**
     * @param {{
     *     options?: Record,
     *     relate?: import('model').SetRelateItem | import('model').SetRelateItem [],
     *     returnUrl?: string,
     *     returnDispatchParams?: Record,
     *     options?: Record,
     *     attributes?: Record,
     * } | Record} [options]
     */
    actionCreate(options) {
		logger.debug(`>>> Entering actionCreate(options=${options})`);
        this.create(options);
		logger.debug(`<<< Exiting actionCreate(options=${options})`);
    }

    // noinspection JSUnusedGlobalSymbols
    beforeEdit() {
		logger.debug('>>> Entering beforeEdit()');
        this.handleCheckAccess('edit');
		logger.debug('<<< Exiting beforeEdit()');
    }

    // noinspection JSUnusedLocalSymbols
    /**
     * @protected
     * @param {module:model} model
     * @param {Record} options
     */
    prepareModelEdit(model, options) {
		logger.debug(`>>> Entering prepareModelEdit(model=${model},options=${options})`);
        this.listenToOnce(model, 'before:save', () => {
            const key = 'list';
			logger.warn(`prepareModelEdit(model=${model},options=${options}): key → ${key}`);

            const stored = this.getStoredMainView(key);
			logger.debug(`prepareModelEdit(model=${model},options=${options}): stored → ${stored}`);

            if (!stored) {
                return;
            }

            if (!('storeViewAfterUpdate' in stored) || !stored.storeViewAfterUpdate) {
                this.clearStoredMainView(key);
				logger.debug(`<<< Exiting prepareModelEdit(model=${model},options=${options})`);
            }
        });
    }

    /**
     * @param {{
     *     id: string,
     *     options?: Record,
     *     model?: import('model').default,
     *     returnUrl?: string,
     *     attributes?: Record,
     *     highlightFieldList?: string[],
     *     returnDispatchParams?: Record,
     * }} options
     */
    actionEdit(options) {
		logger.debug(`>>> Entering actionEdit(options=${options})`);
        const id = options.id;

		logger.debug(`actionEdit(options=${options}): id → ${id}`);
        const optionsOptions = options.options || {};

        this.getModel().then(model => {
            model.id = id;
			logger.debug(`actionEdit(options=${options}): model.id → ${model.id}`);

            if (options.model) {
                model = options.model;
            }

            this.prepareModelEdit(model, options);

            this.showLoadingNotification();

            model
                .fetch({main: true})
                .then(() => {
                    this.hideLoadingNotification();
					const _start_actionEdit = Date.now();
					logger.info(`actionEdit(options=${options}): API call took ${Date.now() - _start_actionEdit} ms`);

                    const o = {
                        scope: this.name,
                        model: model,
                        returnUrl: options.returnUrl,
                        returnDispatchParams: options.returnDispatchParams,
                        params: options,
                    };

                    for (const k in optionsOptions) {
                        o[k] = optionsOptions[k];
                    }

                    if (options.attributes) {
                        o.attributes = options.attributes;
						logger.debug(`actionEdit(options=${options}): o.attributes → ${o.attributes}`);
                    }

                    if (options.highlightFieldList) {
                        o.highlightFieldList = options.highlightFieldList;
						logger.debug(`actionEdit(options=${options}): o.highlightFieldList → ${o.highlightFieldList}`);
                    }

                    this.main(this.getViewName('edit'), o);
                });

            this.listenToOnce(this.baseController, 'action', () => {
                model.abortLastFetch();
            });
        });
    }

    // noinspection JSUnusedGlobalSymbols
    beforeMerge() {
		logger.debug('>>> Entering beforeMerge()');
        this.handleCheckAccess('edit');
		logger.debug('<<< Exiting beforeMerge()');
    }

    // noinspection JSUnusedGlobalSymbols
    /**
     * @param {{
     *     ids: string,
     *     collection: import('collection').default,
     * }} options
     */
    actionMerge(options) {
		logger.debug(`>>> Entering actionMerge(options=${options})`);
        const ids = options.ids.split(',');

		logger.debug(`actionMerge(options=${options}): ids → ${ids}`);
        this.getModel().then((model) => {
            const models = [];

            const proceed = () => {
				logger.debug('>>> Entering proceed()');
                this.main('views/merge', {
                    models: models,
                    scope: this.name,
                    collection: options.collection
                });
				logger.debug('<<< Exiting proceed()');
            };

            let i = 0;

            ids.forEach(id => {
                const current = model.clone();

                current.id = id;
				logger.debug(`actionMerge(options=${options}): current.id → ${current.id}`);
                models.push(current);

                this.listenToOnce(current, 'sync', () => {
                    i++;

                    if (i === ids.length) {
                        proceed();
                    }
                });

                current.fetch();
            });
        });
		logger.info(`actionMerge(options=${options}): API call took ${Date.now() - _start_actionMerge} ms`);
    }

    // noinspection JSUnusedGlobalSymbols
    /**
     * @param {{
     *     id: string,
     *     link: string,
     * }} options
     */
    actionRelated(options) {
		logger.debug(`>>> Entering actionRelated(options=${options})`);
        const id = options.id;
        const link = options.link;
		logger.debug(`actionRelated(options=${options}): id → ${id}`);

        const viewName = this.getViewName('listRelated');
		logger.debug(`actionRelated(options=${options}): viewName → ${viewName}`);

        let model;

        this.getModel()
            .then(m => {
                model = m;
                model.id = id;
				logger.debug(`actionRelated(options=${options}): model → ${model}`);
				logger.debug(`actionRelated(options=${options}): model.id → ${model.id}`);

                return model.fetch({main: true});
            })
            .then(() => {
                const foreignEntityType = model.getLinkParam(link, 'entity');
				logger.info(`actionRelated(options=${options}): API call took ${Date.now() - _start_actionRelated} ms`);
				logger.debug(`actionRelated(options=${options}): foreignEntityType → ${foreignEntityType}`);

                if (!foreignEntityType) {
                    this.baseController.error404();

				logger.debug(`<<< Exiting actionRelated(options=${options})`);
                    throw new Error(`Bad link '${link}'.`);
                }

                return this.collectionFactory.create(foreignEntityType);
            })
            .then(collection => {
                collection.url = model.entityType + '/' + id + '/' + link;

                this.main(viewName, {
                    scope: this.name,
                    model: model,
                    collection: collection,
                    link: link,
                });
            })
			logger.debug(`actionRelated(options=${options}): collection.url → ${collection.url}`);
    }

    /**
     * Get a collection for the current controller.
     *
     * @protected
     * @param {boolean} [usePreviouslyFetched=false] Use a previously fetched. @todo Revise.
     * @return {Promise<module:collection>}
     */
    getCollection(usePreviouslyFetched) {
		logger.debug(`>>> Entering getCollection(usePreviouslyFetched=${usePreviouslyFetched})`);
        if (!this.name) {
            throw new Error('No collection for unnamed controller');
        }

        const entityType = this.entityType || this.name;

        if (usePreviouslyFetched && entityType in this.collectionMap) {
            const collection = this.collectionMap[entityType];

            return Promise.resolve(collection);
        }

        return this.collectionFactory.create(entityType, collection => {
            this.collectionMap[entityType] = collection;

            this.listenTo(collection, 'sync', () => collection.isFetched = true);
        });
		logger.debug(`<<< Exiting getCollection(usePreviouslyFetched=${usePreviouslyFetched})`);
    }

    /**
     * Get a model for the current controller.
     *
     * @protected
     * @param {Function} [callback]
     * @param {Object} [context]
     * @return {Promise<module:model>}
     */
    getModel(callback, context) {
		logger.debug(`>>> Entering getModel(callback=${callback},context=${context})`);
        context = context || this;

        if (!this.name) {
            throw new Error('No collection for unnamed controller');
        }

        const modelName = this.entityType || this.name;

        return this.modelFactory.create(modelName, model => {
            if (callback) {
				logger.debug(`<<< Exiting getModel(callback=${callback},context=${context})`);
                callback.call(context, model);
            }
        });
    }
}

export default RecordController;
