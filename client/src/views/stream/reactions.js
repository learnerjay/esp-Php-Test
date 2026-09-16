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
import ListRecordView from 'views/record/list';
import ReactionsHelper from 'helpers/misc/reactions';
const logger = console;

export default class NoteReactionsView extends View {

    // language=Handlebars
    templateContent = `
        {{#each dataList}}
            <a
                class="reaction-count small text-soft"
                role="button"
                title="{{label}}"
                data-type="{{type}}"
            >
                <span data-role="icon" class="{{iconClass}} {{#if reacted}} text-warning {{/if}}"></span>
                <span data-role="count">{{count}}</span>
            </a>
        {{/each}}
    `

    /**
     * @private
     * @type {string[]}
     */
    availableReactions

    /**
     * @type {Object.<string, string>}
     * @private
     */
    iconClassMap

    /**
     * @private
     * @type {{destroy: function(), show: function()}}
     */
    popover

    /**
     * @param {{
     *     model: import('model').default,
     * }} options
     */
    constructor(options) {
        super(options);
		logger.info(`>>> Entering constructor(options=${options})`);
		logger.info(`<<< Exiting constructor(options=${options})`);
    }

    data() {
		logger.info('>>> Entering data()');
        /** @type {Record.<string, number>} */
        const counts = this.model.attributes.reactionCounts || {};
        /** @type {string[]} */
        const myReactions = this.model.attributes.myReactions || [];

        return {
            dataList: this.availableReactions
                .filter(type => counts[type])
                .map(type => {
                    return {
                        type: type,
                        count: counts[type].toString(),
                        label: this.translate('Reactions') +  ' · ' + this.translate(type, 'reactions'),
                        iconClass: this.iconClassMap[type],
                        reacted: myReactions.includes(type),
                    };
                }),
        }
		logger.info('<<< Exiting data()');
    }

    setup() {
		logger.info('>>> Entering setup()');
        const reactionsHelper = new ReactionsHelper();

		logger.debug(`setup(): reactionsHelper → ${reactionsHelper}`);
        this.availableReactions = reactionsHelper.getAvailableReactions();

        const list = reactionsHelper.getDefinitionList();
		logger.debug(`setup(): list → ${list}`);

        this.iconClassMap = list.reduce((o, it) => {
            o[it.type] = it.iconClass;

            return o;
        }, {});

        this.addHandler('click', 'a.reaction-count', (e, target) => this.showUsers(target.dataset.type));
		logger.info('<<< Exiting setup()');
    }

    /**
     * @private
     * @param {string} type
     */
    async showUsers(type) {
		logger.info(`>>> Entering showUsers(type=${type})`);
        const a = this.element.querySelector(`a.reaction-count[data-type="${type}"]`);

		logger.debug(`showUsers(type=${type}): a → ${a}`);
        /*if (this.popover) {
            this.popover.destroy();
        }*/

        const popover = Espo.Ui.popover(a, {
            placement: 'bottom',
            content: `
                <div class="center-align for-list-view">
                    <span class="fas fa-spinner fa-spin text-soft"></span>
                </div>
            `,
            preventDestroyOnRender: true,
            noToggleInit: true,
            keepElementTitle: true,
            title: this.translate('Reactions') +  ' · ' + this.translate(type, 'reactions'),
            onHide: () => {
                this.popover = undefined;

				logger.debug(`showUsers(type=${type}): this.popover → ${this.popover}`);
                this.trigger('popover-hidden');
            },
        }, this);

		logger.debug(`showUsers(type=${type}): popover → ${popover}`);
        this.popover = popover;

        const id = popover.show();
		logger.debug(`showUsers(type=${type}): id → ${id}`);

        document.querySelector(`#${id}`).classList.add('popover-list-view');

        const selector = `#${id} .popover-content`;

        /** @type {HTMLElement|null} */
        const container = document.querySelector(selector);
		logger.debug(`showUsers(type=${type}): container → ${container}`);

        /** @type {import('collection').default} */
        const users = await this.getCollectionFactory().create('User');
		logger.debug(`showUsers(type=${type}): users → ${users}`);

        users.url = `Note/${this.model.id}/reactors/${type}`;
		logger.debug(`showUsers(type=${type}): users.url → ${users.url}`);
        users.maxSize = this.getConfig().get('recordsPerPageSmall') || 5;

        await users.fetch();
		const _startApi_showUsers_118 = Date.now();
		logger.debug(`showUsers(type=${type}): API call took ${Date.now() - _startApi_showUsers_118} ms`);

        if (!document.body.contains(container)) {
            popover.hide();

            return;
        }

        const listView = new ListRecordView({
            collection: users,
            listLayout: [
                {
                    name: 'name',
                    view: 'views/user/fields/name',
                    link: true,
                }
            ],
            checkboxes: false,
            displayTotalCount: false,
            headerDisabled: true,
            buttonsDisabled: true,
            rowActionsDisabled: true,
        });

		logger.debug(`showUsers(type=${type}): listView → ${listView}`);
        await this.assignView('users', listView);

        listView.setSelector(selector);

        await listView.render();

        this.listenToOnce(listView, 'modal-shown', () => popover.destroy());
		logger.info(`<<< Exiting showUsers(type=${type})`);
    }

    // @todo Prevent popover disappearing.
    reRenderWhenNoPopover() {
		logger.info('>>> Entering reRenderWhenNoPopover()');
        if (this.popover) {
            this.once('popover-hidden', () => this.reRender());

            return;
        }

        this.reRender();
		logger.info('<<< Exiting reRenderWhenNoPopover()');
    }
}
