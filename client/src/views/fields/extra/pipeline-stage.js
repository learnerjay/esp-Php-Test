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

import LinkFieldView from 'views/fields/link';
import Model from 'model';
import EnumFieldView from 'views/fields/enum';
import PipelinesHelper from 'helpers/misc/pipelines';
const logger = console;

export default class PipelineFieldView extends LinkFieldView {

    // language=Handlebars
    listTemplateContent = `
        {{#if stringValue}}
            <span
                class="label label-md label-state label-{{style}}"
                title="{{stringValue}}"
            >{{stringValue}}</span>
        {{/if}}
    `

    // language=Handlebars
    detailTemplateContent = `
        {{#if stringValue}}
            <span
                class="label label-md label-state label-{{style}}"
            >{{stringValue}}</span>
        {{else}}
            {{#if valueIsSet}}
                <span class="none-value">{{translate 'None'}}</span>
            {{else}}
                <span class="loading-value"></span>
            {{/if}}
        {{/if}}
    `

    // language=Handlebars
    editTemplateContent = `
        <div data-sub-field="stage">{{{stageField}}}</div>
    `

    /**
     * @private
     * @type {{id: string, stages: {id: string, name: string, style: string|null}[]}[]}
     */
    pipelines

    data() {
		logger.debug('>>> Entering data()');
        const data = super.data();

        data.stringValue = data.nameValue;
		logger.debug(`data(): data.stringValue → ${data.stringValue}`);

        const pipeline = this.getPipeline();
		logger.debug(`data(): pipeline → ${pipeline}`);

        data.style = 'default';
		logger.debug(`data(): data.style → ${data.style}`);

        if (pipeline && this.model.attributes[this.idName]) {
            const stage = pipeline.stages.find(it => it.id === this.model.attributes[this.idName]);
			logger.debug(`data(): stage → ${stage}`);

            data.style = stage?.style ?? 'default';
        }

        // noinspection JSValidateTypes
		logger.debug('<<< Exiting data()');
        return data;
    }

    setup() {
		logger.debug('>>> Entering setup()');
        super.setup();

        this.pipelines = new PipelinesHelper().get(this.entityType);

        this.setupSub();
		logger.debug('<<< Exiting setup()');
    }

    /**
     * @private
     */
    setupSub() {
		logger.debug('>>> Entering setupSub()');
        this.subModel = new Model();

        const syncModels = () => {
			logger.debug('>>> Entering syncModels()');
            this.subModel.setMultiple({
                stage: this.model.attributes[this.idName],
            });
			logger.debug('<<< Exiting syncModels()');
        };

        syncModels();

        this.listenTo(this.model, `change:${this.idName}`, (m, v, o) => {
            if (!o.ui || o.fromView && o.fromView !== this) {
                syncModels();
            }
        });

        this.listenTo(this.subModel, 'change', (m, o) => o.ui ? this.trigger('change') : null);

        this.listenTo(this.model, 'change:pipelineId pipeline-changed', async () => {
            await this.onEditModeSet()
            await this.reRender();
        });
		logger.debug('<<< Exiting setupSub()');
    }

    /**
     * @private
     * @return {{id: string, stages: {id: string, name: string, style: string|null}[]}|null}
     */
    getPipeline() {
		logger.debug('>>> Entering getPipeline()');
        const pipelineId = this.model.attributes.pipelineId;

        if (!pipelineId) {
		logger.debug('<<< Exiting getPipeline()');
            return null;
        }

        return this.pipelines.find(it => it.id === pipelineId) ?? null;
    }

    onEditModeSet() {
		logger.debug('>>> Entering onEditModeSet()');
        const pipeline = this.getPipeline();

		logger.debug(`onEditModeSet(): pipeline → ${pipeline}`);
        const options = pipeline ? pipeline.stages.map(it => it.id) : [];
		logger.debug(`onEditModeSet(): options → ${options}`);

        const currentId = this.model.attributes[this.idName];

        if (!currentId || !pipeline) {
            options.unshift('');
        }

        if (currentId && !options.includes(currentId)) {
            options.push(currentId);
        }

        const translatedOptions = {};
        const style = {};

        if (pipeline) {
            pipeline.stages.forEach(it => {
                translatedOptions[it.id] = it.name;
                style[it.id] = it.style;
            });
        }

        if (currentId && !translatedOptions[currentId]) {
            translatedOptions[currentId] = this.model.attributes[this.idName] ?? currentId;
        }

        this.enumView = new EnumFieldView({
            name: 'stage',
            model: this.subModel,
            mode: 'edit',
            params: {
                options,
                translatedOptions,
                style,
            },
        });

		logger.debug('<<< Exiting onEditModeSet()');
        return this.assignView('stageField', this.enumView, '[data-sub-field="stage"]');
    }

    fetch() {
		logger.debug('>>> Entering fetch()');
        const id = this.subModel.attributes.stage;
        let name = null;
		logger.info(`fetch(): API call took ${Date.now() - _start_fetch} ms`);
		logger.debug(`fetch(): id → ${id}`);
		logger.debug(`fetch(): name → ${name}`);

        const pipeline = this.getPipeline();

		logger.debug(`fetch(): pipeline → ${pipeline}`);
        if (id && pipeline) {
            name = pipeline.stages.find(it => it.id === id)?.name ?? null;
        }

        // noinspection JSValidateTypes
		logger.debug('<<< Exiting fetch()');
        return {
            [this.idName]: id,
            [this.nameName]: name ?? id,
        };
    }
}
