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

import View from 'view';
const logger = console;

/**
 * @module views/record/row-actions/actions
 */

/**
 * @typedef {{
 *     label?: string,
 *     labelTranslation?: string,
 *     acl?: string,
 *     groupIndex?: number,
 *     name?: string,
 *     text?: string,
 *     html?: string,
 *     viewKey?: string,
 *     iconClass?: string,
 * }} module:views/record/row-actions/actions~item
 */

/**
 * Row actions.
 */
class DefaultRowActionsView extends View {

    template = 'record/row-actions/default'

    /**
     * @private
     * @type {boolean}
     */
    menuIsShown = false

    /**
     * @private
     * @type {module:views/record/row-actions/actions~item[]}
     */
    lastActionList

    /**
     * @private
     * @type {Object.<string, {isAvailable: function(module:model, string)}>}
     */
    handlers

    static ICON_CLASS_VIEW = 'fas fa-expand';
    static ICON_CLASS_EDIT= 'fas fa-pen-to-square';
    static ICON_CLASS_REMOVE = 'fas fa-times';

    /**
     * @param {{
     *    acl?: {
     *        edit?: boolean,
     *        detete?: boolean,
     *    },
     *    model: import('model').default,
     *    rowActionHandlers?: Object.<string, {isAvailable: function(module:model, string)}>,
     *    additionalActionList?: string[],
     *    scope?: string,
     * } & Record} options
     */
    constructor(options) {
        super(options);
		logger.debug(`>>> Entering constructor(options=${options})`);

        this.options = options;
		logger.debug(`constructor(options=${options}): this.options → ${this.options}`);
		logger.debug(`<<< Exiting constructor(options=${options})`);
    }

    setup() {
		logger.debug('>>> Entering setup()');
        this.options.acl = this.options.acl || {};
        this.scope = this.options.scope || this.model.entityType;

		logger.debug(`setup(): this.scope → ${this.scope}`);
        // noinspection JSValidateTypes
        this.handlers = this.options.rowActionHandlers || {};

		logger.debug(`setup(): this.handlers → ${this.handlers}`);
        /** @type {module:views/record/row-actions/actions~item[]} */
        this.additionalActionDataList = [];

		logger.debug(`setup(): this.additionalActionDataList → ${this.additionalActionDataList}`);
        this.setupAdditionalActions();

        const handleReRender = (/** Record */o) => {
			logger.debug('>>> Entering handleReRender()');
            if (o.keepRowActions) {
                return;
            }

            if (this.menuIsShown) {
                this.once('menu-hidden', () => this.reRender({buffer: true}));

                return;
            }

            this.reRender({buffer: true});
			logger.debug('<<< Exiting handleReRender()');
        };

        this.listenTo(this.model, 'change', (m, /** Record */o) => handleReRender(o));

        if (this.model.collection && this.model.collection.parentModel) {
            // Access to actions can be defined by a parent model.
            this.listenTo(this.model.collection.parentModel, 'sync', (m, r, /** Record */o) => {
                if (!this.lastActionList) {
                    return;
                }

                setTimeout(() => {
                    if (Espo.Utils.areEqual(this.lastActionList, this.getActionList())) {
                        return true;
                    }

                    handleReRender(o);
                }, 0);
            });
			logger.debug('<<< Exiting setup()');
        }
    }

    afterRender() {
		logger.debug('>>> Entering afterRender()');
        this.menuIsShown = false;

        const $dd = this.$el.find('button[data-toggle="dropdown"]').parent();
		logger.debug(`afterRender(): this.menuIsShown → ${this.menuIsShown}`);

        let isChecked = false;

        $dd.on('show.bs.dropdown', () => {
            const $el = this.$el.closest('.list-row');

            isChecked = false;

            if ($el.hasClass('active')) {
                isChecked = true;
            }

            $el.addClass('active');

            this.menuIsShown = true;
        });

        $dd.on('hide.bs.dropdown', () => {
            if (!isChecked) {
                this.$el.closest('.list-row').removeClass('active');
            }

            this.menuIsShown = false;
            this.trigger('menu-hidden');
        });
		logger.debug('<<< Exiting afterRender()');
    }

    /**
     * Get an action list.
     *
     * @return {import('views/record/list').RowAction[]}
     */
    getActionList() {
		logger.debug('>>> Entering getActionList()');
        /** @type {import('views/record/list').RowAction[]} */
        const list = [{
            action: 'quickView',
            label: 'View',
            data: {
                id: this.model.id
            },
            link: `#${this.model.entityType}/view/${this.model.id}`,
            groupIndex: 0,
            iconClass: DefaultRowActionsView.ICON_CLASS_VIEW,
        }];

        if (this.checkAccess('edit')) {
            list.push({
                action: 'quickEdit',
                label: 'Edit',
                data: {
                    id: this.model.id
                },
                link: `#${this.model.entityType}/edit/${this.model.id}`,
                groupIndex: 0,
                iconClass: DefaultRowActionsView.ICON_CLASS_EDIT,
            });
        }

        this.getAdditionalActionList().forEach(item => list.push(item));

        if (this.checkAccess('delete')) {
            list.push({
                action: 'quickRemove',
                label: 'Remove',
                data: {
                    id: this.model.id,
                },
                groupIndex: 0,
                iconClass: DefaultRowActionsView.ICON_CLASS_REMOVE,
            });
        }

		logger.debug('<<< Exiting getActionList()');
        return list;
    }

    /**
     * Not to be overridden.
     *
     * @protected
     * @return {import('views/record/list').RowAction[]}
     */
    getAdditionalActionList() {
		logger.debug('>>> Entering getAdditionalActionList()');
        const list = [];

        this.additionalActionDataList.forEach(item => {
            const handler = this.handlers[item.name];

            if (handler && !handler.isAvailable(this.model, item.name)) {
                return;
            }

            if (item.acl && item.acl !== 'read') {
                if (!this.getAcl().checkModel(this.model, item.acl)) {
                    return;
                }
            }

            list.push({
                action: 'rowAction',
                text: item.text,
                data: {
                    id: this.model.id,
                    actualAction: item.name,
                },
                groupIndex: item.groupIndex,
                iconClass: item.iconClass,
            });
        });

		logger.debug('<<< Exiting getAdditionalActionList()');
        return list;
    }

    data() {
		logger.debug('>>> Entering data()');
        /** @type {Array<module:views/record/row-actions/actions~item[]>} */
        const dropdownGroups = [];

        const actionList = this.getActionList();
		logger.debug(`data(): actionList → ${actionList}`);

        this.lastActionList = actionList;

		logger.debug(`data(): this.lastActionList → ${this.lastActionList}`);
        actionList.forEach(item => {
            // For bc.
            if (item === false) {
                return;
            }

            const index = (item.groupIndex === undefined ? 9999 : item.groupIndex) + 100;

            if (dropdownGroups[index] === undefined) {
                dropdownGroups[index] = [];
            }

            dropdownGroups[index].push(item);
        });

        const dropdownItemList = [];

        dropdownGroups.forEach(list => {
            list.forEach(it => dropdownItemList.push(it));

            dropdownItemList.push(false);
        });

		logger.debug('<<< Exiting data()');
        return {
            acl: this.options.acl,
            actionList: dropdownItemList,
            scope: this.model.entityType,
        };
    }

    setupAdditionalActions() {
		logger.debug('>>> Entering setupAdditionalActions()');
        const list = this.options.additionalActionList;

        if (!list) {
            return;
        }

        const defs = this.getMetadata().get(`clientDefs.${this.scope}.rowActionDefs`) || {};
		logger.debug(`setupAdditionalActions(): defs → ${defs}`);

        list.forEach(action => {
            /**
             * @type {{
             *     label?: string,
             *     labelTranslation?: string,
             *     acl?: string,
             *     groupIndex?: number,
             *     iconClass?: string,
             * }}
             */
            const itemDefs = defs[action] || {};

            const text = itemDefs.labelTranslation ?
                this.getLanguage().translatePath(itemDefs.labelTranslation) :
                this.getLanguage().translate(itemDefs.label, 'labels', this.model.entityType);

            this.additionalActionDataList.push({
                name: action,
                acl:  itemDefs.acl,
                text: text,
                groupIndex: itemDefs.groupIndex,
                iconClass: itemDefs.iconClass,
            });
        });
		logger.debug('<<< Exiting setupAdditionalActions()');
    }

    /**
     * @protected
     * @param {string} action
     * @retyrn {boolean}
     * @since 9.0.0
     */
    checkAccess(action) {
		logger.debug(`>>> Entering checkAccess(action=${action})`);
        if (typeof this.options.acl[action] === 'boolean') {
		logger.debug(`<<< Exiting checkAccess(action=${action})`);
            return this.options.acl[action];
        }

        return this.getAcl().checkModel(this.model, action);
    }
}

export default DefaultRowActionsView;
