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

import LinkMultipleWithColumnsFieldView from 'views/fields/link-multiple-with-columns';
const logger = console;

class AccountsFieldView extends LinkMultipleWithColumnsFieldView {

    getAttributeList() {
		logger.debug('>>> Entering getAttributeList()');
        const list = super.getAttributeList();

		logger.debug(`getAttributeList(): list → ${list}`);
        list.push('accountId');
        list.push('accountName');
        list.push('title');

		logger.debug('<<< Exiting getAttributeList()');
        return list;
    }

    setup() {
		logger.debug('>>> Entering setup()');
        super.setup();

        this.events['click [data-action="switchPrimary"]'] = e => {
            const $target = $(e.currentTarget);
            const id = $target.data('id');

            if (!$target.hasClass('active')) {
                this.$el.find('button[data-action="switchPrimary"]')
                    .removeClass('active')
                    .children()
                    .addClass('text-muted');

                $target.addClass('active')
                    .children()
                    .removeClass('text-muted');

                this.setPrimaryId(id);
            }
        };

        this.primaryIdFieldName = 'accountId';
        this.primaryNameFieldName = 'accountName';
        this.primaryRoleFieldName = 'title';

        this.primaryId = this.model.get(this.primaryIdFieldName);
		logger.debug(`setup(): this.primaryIdFieldName → ${this.primaryIdFieldName}`);
        this.primaryName = this.model.get(this.primaryNameFieldName);

        this.listenTo(this.model, 'change:' + this.primaryIdFieldName, () => {
            this.primaryId = this.model.get(this.primaryIdFieldName);
			logger.debug(`setup(): this.primaryNameFieldName → ${this.primaryNameFieldName}`);
            this.primaryName = this.model.get(this.primaryNameFieldName);
        });

        if (this.isEditMode() || this.isDetailMode()) {
			logger.debug(`setup(): this.primaryRoleFieldName → ${this.primaryRoleFieldName}`);
            this.events['click a[data-action="setPrimary"]'] = (e) => {
                const id = $(e.currentTarget).data('id');
				logger.debug(`setup(): id → ${id}`);

                this.setPrimaryId(id);
                this.reRender();
				logger.debug('<<< Exiting setup()');
            }
        }
    }

    setPrimaryId(id) {
		logger.debug(`>>> Entering setPrimaryId(id=${id})`);
        this.primaryId = id;

        if (id) {
			logger.debug(`setPrimaryId(id=${id}): this.primaryId → ${this.primaryId}`);
            this.primaryName = this.nameHash[id];
        } else {
            this.primaryName = null;
			logger.debug(`setPrimaryId(id=${id}): this.primaryName → ${this.primaryName}`);
        }

        this.trigger('change');
		logger.debug(`<<< Exiting setPrimaryId(id=${id})`);
    }

    renderLinks() {
		logger.debug('>>> Entering renderLinks()');
        if (this.primaryId) {
            this.addLinkHtml(this.primaryId, this.primaryName);
        }

        this.ids.forEach(id => {
            if (id !== this.primaryId) {
                this.addLinkHtml(id, this.nameHash[id]);
				logger.debug('<<< Exiting renderLinks()');
            }
        });
    }

    getValueForDisplay() {
		logger.debug('>>> Entering getValueForDisplay()');
        if (this.isDetailMode() || this.isListMode()) {
            const itemList = [];

            if (this.primaryId) {
                itemList.push(this.getDetailLinkHtml(this.primaryId, this.primaryName));
            }

            this.ids.forEach(id => {
                if (id !== this.primaryId) {
                    itemList.push(this.getDetailLinkHtml(id));
                }
            });

			logger.debug('<<< Exiting getValueForDisplay()');
            return itemList
                .map(item => {
                    return $('<div>')
                        .addClass('link-multiple-item')
                        .html(item)
                        .get(0).outerHTML;
                })
                .join('');
        }
    }

    getDetailLinkHtml(id, name) {
		logger.debug(`>>> Entering getDetailLinkHtml(id=${id},name=${name})`);
        const html = super.getDetailLinkHtml(id, name);

		logger.debug(`getDetailLinkHtml(id=${id},name=${name}): html → ${html}`);
        if (this.getColumnValue(id, 'isInactive')) {
            const $el = $('<div>').html(html);

            $el.find('a').css('text-decoration', 'line-through');

		logger.debug(`<<< Exiting getDetailLinkHtml(id=${id},name=${name})`);
            return $el.get(0).innerHTML;
        }

        return html;
    }

    afterAddLink(id) {
		logger.debug(`>>> Entering afterAddLink(id=${id})`);
        super.afterAddLink(id);

        if (this.ids.length === 1) {
            this.primaryId = id;
            this.primaryName = this.nameHash[id];
			logger.debug(`afterAddLink(id=${id}): this.primaryId → ${this.primaryId}`);
        }

		logger.debug(`afterAddLink(id=${id}): this.primaryName → ${this.primaryName}`);
        this.controlPrimaryAppearance();
		logger.debug(`<<< Exiting afterAddLink(id=${id})`);
    }

    afterDeleteLink(id) {
		logger.debug(`>>> Entering afterDeleteLink(id=${id})`);
        super.afterDeleteLink(id);

        if (this.ids.length === 0) {
            this.primaryId = null;
            this.primaryName = null;
			logger.debug(`afterDeleteLink(id=${id}): this.primaryId → ${this.primaryId}`);

		logger.debug(`afterDeleteLink(id=${id}): this.primaryName → ${this.primaryName}`);
            return;
        }

        if (id === this.primaryId) {
            this.primaryId = this.ids[0];
            this.primaryName = this.nameHash[this.primaryId];
        }

        this.controlPrimaryAppearance();
		logger.debug(`<<< Exiting afterDeleteLink(id=${id})`);
    }

    controlPrimaryAppearance() {
		logger.debug('>>> Entering controlPrimaryAppearance()');
        this.$el.find('li.set-primary-list-item').removeClass('hidden');

        if (this.primaryId) {
            this.$el.find('li.set-primary-list-item[data-id="'+this.primaryId+'"]').addClass('hidden');
			logger.debug('<<< Exiting controlPrimaryAppearance()');
        }
    }

    addLinkHtml(id, name) {
		logger.debug(`>>> Entering addLinkHtml(id=${id},name=${name})`);
        name = name || id;

		logger.debug(`addLinkHtml(id=${id},name=${name}): name → ${name}`);
        if (this.isSearchMode()) {
			logger.debug(`<<< Exiting addLinkHtml(id=${id},name=${name})`);
            return super.addLinkHtml(id, name);
        }

        const $el = super.addLinkHtml(id, name);

        const isPrimary = id === this.primaryId;

        const $a = $('<a>')
            .attr('role', 'button')
            .attr('tabindex', '0')
            .attr('data-action', 'setPrimary')
            .attr('data-id', id)
            .text(this.translate('Set Primary', 'labels', 'Account'));

        const $li = $('<li>')
            .addClass('set-primary-list-item')
            .attr('data-id', id)
            .append($a);

        if (isPrimary || this.ids.length === 1) {
            $li.addClass('hidden');
        }

        $el.find('ul.dropdown-menu').append($li);

        if (this.getColumnValue(id, 'isInactive')) {
            $el.find('div.link-item-name').css('text-decoration', 'line-through');
        }
    }

    fetch() {
		logger.debug('>>> Entering fetch()');
        const data = super.fetch();

		const _start_fetch = Date.now();
		logger.debug(`fetch(): data → ${data}`);
        data[this.primaryIdFieldName] = this.primaryId;
        data[this.primaryNameFieldName] = this.primaryName;
        data[this.primaryRoleFieldName] = (this.columns[this.primaryId] || {}).role || null;

        // noinspection JSUnresolvedReference
        data.accountIsInactive = (this.columns[this.primaryId] || {}).isInactive || false;

        if (!this.primaryId) {
            data[this.primaryRoleFieldName] = null;
            data.accountIsInactive = null;
			logger.debug(`fetch(): data.accountIsInactive → ${data.accountIsInactive}`);
        }

		logger.info(`fetch(): API call took ${Date.now() - _start_fetch} ms`);
		logger.debug('<<< Exiting fetch()');
        return data;
    }
}

export default AccountsFieldView;
