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

import BaseFieldView from 'views/fields/base';
import EmailFromAddressFieldView from 'views/email/fields/from-address-varchar';
import EmailEmailAddressFieldView from 'views/email/fields/email-address';
import Autocomplete from 'ui/autocomplete';
const logger = console;

class EmailAddressVarcharFieldView extends BaseFieldView {

    detailTemplate = 'email/fields/email-address-varchar/detail'
    editTemplate = 'email/fields/email-address-varchar/edit'

    emailAddressRegExp = new RegExp(
        /^[-!#$%&'*+/=?^_`{|}~A-Za-z0-9]+(?:\.[-!#$%&'*+/=?^_`{|}~A-Za-z0-9]+)*/.source +
        /@([A-Za-z0-9]([A-Za-z0-9-]*[A-Za-z0-9])?\.)+[A-Za-z0-9][A-Za-z0-9-]*[A-Za-z0-9]/.source
    )

    // noinspection JSCheckFunctionSignatures
    data() {
		logger.debug('>>> Entering data()');
        const data = super.data();

        data.valueIsSet = this.model.has(this.name);
        data.maxLength = 254;
		logger.debug(`data(): data.maxLength → ${data.maxLength}`);
        data.hasSelectAddress = this.hasSelectAddress;
		logger.debug(`data(): data.hasSelectAddress → ${data.hasSelectAddress}`);

        // noinspection JSValidateTypes
		logger.debug('<<< Exiting data()');
        return data;
    }

    events = {
        /** @this EmailAddressVarcharFieldView */
        'click a[data-action="clearAddress"]': function (e) {
			logger.debug(`>>> Entering function(e=${e})`);
            const address = $(e.currentTarget).data('address').toString();

            this.deleteAddress(address);
			logger.debug(`<<< Exiting function(e=${e})`);
        },
        /** @this EmailAddressVarcharFieldView */
        'keyup input': function (e) {
            if (!this.isEditMode()) {
                return;
            }

            const key = Espo.Utils.getKeyFromKeyEvent(e);

            if (
                key === 'Comma' ||
                key === 'Semicolon' ||
                key === 'Enter'
            ) {
				logger.warn(`function(e=${e}): key → ${key}`);
                const $input = $(e.currentTarget);

                const address = this.obtainEmailAddressFromString($input.val());
				logger.debug(`function(e=${e}): address → ${address}`);

                if (address) {
                    this.addAddress(address, '');

                    $input.val('');
                }
            }
        },
        /** @this EmailAddressVarcharFieldView */
        'change input': function (e) {
            if (!this.isEditMode()) {
                return;
            }

            const $input = $(e.currentTarget);

            const address = this.obtainEmailAddressFromString($input.val());

            if (address) {
                this.addAddress(address, '');

                $input.val('');
            }
        },
        /** @this EmailAddressVarcharFieldView */
        'click [data-action="createContact"]': function (e) {
            const address = $(e.currentTarget).data('address');

            EmailFromAddressFieldView.prototype.createPerson.call(this, 'Contact', address);
        },
        /** @this EmailAddressVarcharFieldView */
        'click [data-action="createLead"]': function (e) {
            const address = $(e.currentTarget).data('address');

            EmailFromAddressFieldView.prototype.createPerson.call(this, 'Lead', address);
        },
        /** @this EmailAddressVarcharFieldView */
        'click [data-action="addToContact"]': function (e) {
            const address = $(e.currentTarget).data('address');

            EmailFromAddressFieldView.prototype.addToPerson.call(this, 'Contact', address);
        },
        /** @this EmailAddressVarcharFieldView */
        'click [data-action="addToLead"]': function (e) {
            const address = $(e.currentTarget).data('address');

            EmailFromAddressFieldView.prototype.addToPerson.call(this, 'Lead', address);
        },
        /** @this EmailAddressVarcharFieldView */
        'auxclick a[href][data-scope][data-id]': function (e) {
            const isCombination = e.button === 1 && (e.ctrlKey || e.metaKey);

            if (!isCombination) {
                return;
            }

            const $target = $(e.currentTarget);

            const id = $target.attr('data-id');
            const scope = $target.attr('data-scope');

            e.preventDefault();
            e.stopPropagation();

            EmailFromAddressFieldView.prototype.quickView.call(this, {
                id: id,
                scope: scope,
            });
        },
    }

    /**
     *
     * @param {string} input
     * @return {string}
     */
    obtainEmailAddressFromString(input) {
		logger.debug(`>>> Entering obtainEmailAddressFromString(input=${input})`);
        input = input.replace(',', '').replace(';', '').trim();

		logger.debug(`obtainEmailAddressFromString(input=${input}): input → ${input}`);
        const address = input.split(' ').find(it => it.includes('@'));
		logger.debug(`obtainEmailAddressFromString(input=${input}): address → ${address}`);

        if (!address) {
            return undefined;
        }

        if (!this.checkEmailAddressInString(address)) {
		logger.debug(`<<< Exiting obtainEmailAddressFromString(input=${input})`);
            return undefined;
        }

        return address;
    }

    getAutocompleteMaxCount() {
		logger.debug('>>> Entering getAutocompleteMaxCount()');
        if (this.autocompleteMaxCount) {
		logger.debug('<<< Exiting getAutocompleteMaxCount()');
            return this.autocompleteMaxCount;
        }

        return this.getConfig().get('recordsPerPage');
    }

    getAttributeList() {
		logger.debug('>>> Entering getAttributeList()');
        const list = super.getAttributeList();

		logger.debug(`getAttributeList(): list → ${list}`);
        list.push('nameHash');
        list.push('typeHash');
        list.push('idHash');
        list.push('accountId');
        list.push(this.name + 'EmailAddressesNames');
        list.push(this.name + 'EmailAddressesIds');

		logger.debug('<<< Exiting getAttributeList()');
        return list;
    }

    setup() {
		logger.debug('>>> Entering setup()');
        this.setupSelectAddress();

        this.on('render', () => this.initAddressList());
		logger.debug('<<< Exiting setup()');
    }

    /**
     * @private
     */
    setupSelectAddress() {
		logger.debug('>>> Entering setupSelectAddress()');
        const list = /** @type {string[]} */this.getConfig().get('emailAddressSelectEntityTypeList') || [];

		logger.debug(`setupSelectAddress(): list → ${list}`);
        this.selectAddressEntityTypeList = list.filter(it => this.getAcl().checkScope(it));
        this.hasSelectAddress = this.selectAddressEntityTypeList.length !== 0;

        this.addActionHandler('selectAddress', () => {
            const entityType = this.selectAddressEntityTypeList[0];

            this.processSelectEntityType(entityType);
        });
		logger.debug('<<< Exiting setupSelectAddress()');
    }

    /**
     * @param {string} entityType
     */
    async processSelectEntityType(entityType) {
		logger.debug(`>>> Entering processSelectEntityType(entityType=${entityType})`);
        const viewName = this.getMetadata().get(['clientDefs', entityType, 'modalViews', 'select']) ||
            'views/modals/select-records';

		logger.debug(`processSelectEntityType(entityType=${entityType}): viewName → ${viewName}`);
        const headerText = this.translate('Select') + ' · ' + this.translate(this.name, 'fields', 'Email');
		logger.debug(`processSelectEntityType(entityType=${entityType}): headerText → ${headerText}`);

        const filters = {
            emailAddress: {
                type: 'isNotNull',
                data: {
                    type: 'isNotEmpty',
                },
            },
            emailAddressIsInvalid: {
                type: 'isFalse',
                data: {
                    type: 'isFalse',
                },
            },
        };

        if (
            entityType === 'Contact' &&
            (
                this.model.attributes.parentId && this.model.attributes.parentType === 'Account' ||
                this.model.attributes.accountId
            )
        ) {
            const accountId = this.model.attributes.accountId || this.model.attributes.parentId;
			logger.debug(`processSelectEntityType(entityType=${entityType}): accountId → ${accountId}`);
            const accountName = this.model.attributes.accountId ?
                this.model.attributes.accountName : this.model.attributes.parentName;

            filters.accounts = {
                field: 'accounts',
                type: 'linkedWith',
                value: [accountId],
                data: {
                    nameHash: {[accountId]: accountName},
                },
            };
        }

		logger.debug(`processSelectEntityType(entityType=${entityType}): filters.accounts → ${filters.accounts}`);
        /** @type {module:views/modals/select-records~Options} */
        const options = {
            entityType: entityType,
            multiple: true,
            createButton: false,
            mandatorySelectAttributeList: ['emailAddress'],
            headerText: headerText,
            filters: filters,
            onSelect: models => {
                models
                    .filter(model => model.attributes.emailAddress)
                    .forEach(model => {
                        const address = model.attributes.emailAddress;

                        if (this.addressList.includes(address)) {
                            return;
                        }

                        this.addressList.push(address);
                        this.nameHash[address] = model.attributes.name;
                        this.idHash[address] = model.id;
                        this.typeHash[address] = model.entityType;

                        this.addAddressHtml(address, model.attributes.name);
                    });

                this.trigger('change');
            },
        };

        const view = /** @type {import('views/modals/select-records').default} */
            await this.createView('modal', viewName, options);
			logger.debug(`processSelectEntityType(entityType=${entityType}): view → ${view}`);

        this.selectAddressEntityTypeList.forEach(itemEntityType => {
            view.addButton({
                name: 'selectEntityType' + itemEntityType,
                style: 'text',
                position: 'right',
                label: this.translate(itemEntityType, 'scopeNamesPlural'),
                className: itemEntityType === entityType ? 'active btn-xs-wide' : 'btn-xs-wide',
                disabled: itemEntityType === entityType,
                onClick: () => {
                    this.clearView('modal');

                    this.processSelectEntityType(itemEntityType);
                },
            }, false, true);
        });

        await view.render();
		logger.debug(`<<< Exiting processSelectEntityType(entityType=${entityType})`);
    }

    initAddressList() {
		logger.debug('>>> Entering initAddressList()');
        this.nameHash = {};

        this.addressList = (this.model.get(this.name) || '')
            .split(';')
            .filter((item) => {
                return item !== '';
            })
            .map(item => {
                return item.trim();
            });

        this.idHash = this.idHash || {};
        this.typeHash = this.typeHash || {};
        this.nameHash = this.nameHash || {};

        _.extend(this.typeHash, this.model.get('typeHash') || {});
		logger.debug(`initAddressList(): this.idHash → ${this.idHash}`);
        _.extend(this.nameHash, this.model.get('nameHash') || {});
        _.extend(this.idHash, this.model.get('idHash') || {});
		logger.debug(`initAddressList(): this.typeHash → ${this.typeHash}`);

        this.nameHash = _.clone(this.nameHash);
        this.typeHash = _.clone(this.typeHash);
        this.idHash = _.clone(this.idHash);
    }

    afterRender() {
		logger.debug('>>> Entering afterRender()');
        super.afterRender();

        if (this.isEditMode()) {
            this.$input = this.$element = this.$el.find('input');

            this.addressList.forEach(item => {
                this.addAddressHtml(item, this.nameHash[item] || '');
            });

            /** @type {module:ajax.AjaxPromise & Promise<any>} */
            let lastAjaxPromise;

            const autocomplete = new Autocomplete(this.$input.get(0), {
                name: this.name,
                autoSelectFirst: true,
                triggerSelectOnValidInput: false,
                focusOnSelect: true,
                minChars: 1,
                forceHide: true,
                onSelect: item => {
                    this.addAddress(
                        item.emailAddress,
                        item.entityName,
                        item.entityType,
                        item.entityId
                    );

                    this.$input.val('');
                },
                formatResult: item => {
                    return this.getHelper().escapeString(item.name) + ' &#60;' +
                        this.getHelper().escapeString(item.id) + '&#62;';
                },
                lookupFunction: query => {
                    if (lastAjaxPromise && lastAjaxPromise.getReadyState() < 4) {
                        lastAjaxPromise.abort();
                    }

                    lastAjaxPromise = Espo.Ajax
                        .getRequest('EmailAddress/search', {
                            q: query,
                            maxSize: this.getAutocompleteMaxCount(),
                            onlyActual: true,
                        });

                    return lastAjaxPromise.then(/** Record[] */response => {
                        return response.map(item => {
                            return {
                                id: item.emailAddress,
                                name: item.entityName,
                                emailAddress: item.emailAddress,
                                entityId: item.entityId,
                                entityName: item.entityName,
                                entityType: item.entityType,
                                data: item.emailAddress,
                                value: item.emailAddress,
                            };
                        });
                    });
                },
            });

			logger.debug(`afterRender(): autocomplete → ${autocomplete}`);
            this.once('render remove', () => autocomplete.dispose());
        }

        if (this.mode === 'search' && this.getAcl().check('Email', 'create')) {
            EmailEmailAddressFieldView.prototype.initSearchAutocomplete.call(this);
        }

        if (this.mode === 'search') {
            this.$input.on('input', () => {
                this.trigger('change');
            });
			logger.debug('<<< Exiting afterRender()');
        }
    }

    checkEmailAddressInString(string) {
		logger.debug(`>>> Entering checkEmailAddressInString(string=${string})`);
        const arr = string.match(this.emailAddressRegExp);

		logger.debug(`checkEmailAddressInString(string=${string}): arr → ${arr}`);
        if (!arr || !arr.length) {
		logger.debug(`<<< Exiting checkEmailAddressInString(string=${string})`);
            return;
        }

        return true;
    }

    /**
     *
     * @param {string} address
     * @param {string} name
     * @param {string} [type]
     * @param {string} [id]
     */
    addAddress(address, name, type, id) {
		logger.debug(`>>> Entering addAddress(address=${address},name=${name},type=${type},id=${id})`);
        if (name === '') {
            const nameHash = this.model.attributes.nameHash ?? {};

            if (address in nameHash) {
                name = nameHash[address];
            }
        }

		logger.debug(`addAddress(address=${address},name=${name},type=${type},id=${id}): name → ${name}`);
        if (type === undefined) {
            const typeHash = this.model.attributes.typeHash ?? {};

            if (address in typeHash) {
                type = typeHash[address];
            }
        }

        if (id === undefined) {
            const idHash = this.model.attributes.idHash ?? {};

            if (address in idHash) {
                id = idHash[address];
            }
        }

		logger.debug(`addAddress(address=${address},name=${name},type=${type},id=${id}): id → ${id}`);
        if (this.justAddedAddress) {
            this.deleteAddress(this.justAddedAddress);
        }

        this.justAddedAddress = address;

		logger.debug(`addAddress(address=${address},name=${name},type=${type},id=${id}): this.justAddedAddress → ${this.justAddedAddress}`);
        setTimeout(() => {
            this.justAddedAddress = null;
        }, 100);

        address = address.trim();

        if (!type) {
            const arr = address.match(this.emailAddressRegExp);
			logger.debug(`addAddress(address=${address},name=${name},type=${type},id=${id}): arr → ${arr}`);

            if (!arr || !arr.length) {
                return;
            }

            address = arr[0];
        }

        if (!~this.addressList.indexOf(address)) {
            this.addressList.push(address);
            this.nameHash[address] = name;

            if (type) {
                this.typeHash[address] = type;
            }

            if (id) {
                this.idHash[address] = id;
            }

            this.addAddressHtml(address, name);
            this.trigger('change');
        }
		logger.debug(`<<< Exiting addAddress(address=${address},name=${name},type=${type},id=${id})`);
    }

    /**
     * @private
     * @param {string} address
     * @param {string} name
     */
    addAddressHtml(address, name) {
		logger.debug(`>>> Entering addAddressHtml(address=${address},name=${name})`);
        const $container = this.$el.find('.link-container');

        const entityType = this.typeHash[address];
        const id = this.idHash[address];
		logger.debug(`addAddressHtml(address=${address},name=${name}): id → ${id}`);

        let avatarHtml = '';
		logger.debug(`addAddressHtml(address=${address},name=${name}): avatarHtml → ${avatarHtml}`);

        const $text = $('<span>');

        if (name) {
            if (entityType === 'User' && id) {
                avatarHtml = this.getHelper().getAvatarHtml(id, 'small', 18, 'avatar-link');
            } else {
                avatarHtml = this.getHelper().getScopeColorIconHtml(entityType);
            }

            $text.append(
                $('<span>').text(name),
                '<span class="no-select"> </span>',
                $('<span>').addClass('text-muted middle-dot'),
                '<span class="no-select"> </span>'
            );
        }

        $text.append(
            $('<span>').text(address)
        );

        const $div = $('<div>')
            .attr('data-address', address)
            .addClass('list-group-item')
            .append(
                avatarHtml,
                $('<a>')
                    .attr('data-address', address)
                    .attr('role', 'button')
                    .attr('tabindex', '0')
                    .attr('data-action', 'clearAddress')
                    .addClass('pull-right')
                    .append(
                        $('<span>').addClass('fas fa-times')
                    ),
                $text
            );

        $container.append($div);
		logger.debug(`<<< Exiting addAddressHtml(address=${address},name=${name})`);
    }

    deleteAddress(address) {
		logger.debug(`>>> Entering deleteAddress(address=${address})`);
        this.deleteAddressHtml(address);

        const index = this.addressList.indexOf(address);

        if (index > -1) {
            this.addressList.splice(index, 1);
        }

        delete this.nameHash[address];

        this.trigger('change');
		logger.debug(`<<< Exiting deleteAddress(address=${address})`);
    }

    deleteAddressHtml(address) {
		logger.debug(`>>> Entering deleteAddressHtml(address=${address})`);
        this.$el.find('.list-group-item[data-address="' + address + '"]').remove();
		logger.debug(`<<< Exiting deleteAddressHtml(address=${address})`);
    }

    fetch() {
		logger.debug('>>> Entering fetch()');
        const data = {};

		logger.info(`fetch(): API call took ${Date.now() - _start_fetch} ms`);
        data[this.name] = this.addressList.join(';');

		logger.debug('<<< Exiting fetch()');
        return data;
    }

    fetchSearch() {
		logger.debug('>>> Entering fetchSearch()');
        const value = this.$element.val().trim();

		logger.debug(`fetchSearch(): value → ${value}`);
        if (value) {
            return {
                type: 'equals',
                value: value,
            };
        }

		logger.debug('<<< Exiting fetchSearch()');
        return null;
    }

    getValueForDisplay() {
		logger.debug('>>> Entering getValueForDisplay()');
        if (this.isDetailMode()) {
            const names = [];

            this.addressList.forEach((address) => {
                names.push(this.getDetailAddressHtml(address));
            });

			logger.debug('<<< Exiting getValueForDisplay()');
            return names.join('');
        }
    }

    getDetailAddressHtml(address) {
		logger.debug(`>>> Entering getDetailAddressHtml(address=${address})`);
        if (!address) {
            return '';
        }

        const name = this.nameHash[address] || null;
		logger.debug(`getDetailAddressHtml(address=${address}): name → ${name}`);
        const entityType = this.typeHash[address] || null;
        const id = this.idHash[address] || null;
		logger.debug(`getDetailAddressHtml(address=${address}): id → ${id}`);

        if (id) {
            let avatarHtml = '';
			logger.debug(`getDetailAddressHtml(address=${address}): avatarHtml → ${avatarHtml}`);

            if (entityType === 'User') {
                avatarHtml = this.getHelper().getAvatarHtml(id, 'small', 18, 'avatar-link');
            } else {
                avatarHtml = this.getHelper().getScopeColorIconHtml(entityType);
            }

            const className = this.mode === this.MODE_LIST ? 'text-default' : 'text-record';

            return $('<div class="email-address-detail-item">')
                .append(
                    avatarHtml,
                    $('<a>')
                        .attr('href', `#${entityType}/view/${id}`)
                        .attr('data-scope', entityType)
                        .attr('data-id', id)
                        .addClass(className)
                        .text(name),
                    ' <span class="text-muted middle-dot"></span> ',
                    $('<span>').text(address)
                )
                .get(0).outerHTML;
        }

        const $div = $('<div>');

        if (name) {
            $div.append(
                $('<span>')
                    .addClass('email-address-line')
                    .text(name)
                    .append(' <span class="text-muted middle-dot"></span> ')
                    .append(
                        $('<span>').text(address)
                    )
            );
        }
        else {
            $div.append(
                $('<span>')
                    .addClass('email-address-line')
                    .text(address)
            );
        }

        if (this.getAcl().check('Contact', 'create') || this.getAcl().check('Lead', 'create')) {
            $div.prepend(
                EmailFromAddressFieldView.prototype.getCreateHtml.call(this, address)
            );
        }

		logger.debug(`<<< Exiting getDetailAddressHtml(address=${address})`);
        return $div.get(0).outerHTML;
    }

    validateRequired() {
		logger.debug('>>> Entering validateRequired()');
        if (this.model.get('status') === 'Draft') {
		logger.debug('<<< Exiting validateRequired()');
            return false;
        }

        return super.validateRequired();
    }
}

export default EmailAddressVarcharFieldView;
