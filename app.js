// ==================== 全局变量初始化 ====================
let scene, camera, renderer, controls;
let gridGroup, cubeGroup;
const cubes = {}; // 存储每个格子的正方体数组
const gridSize = 5;
const cubeSize = 1.8;
const spacing = 2.0;
const offset = (gridSize - 1) * spacing / 2;

// 正方体六面颜色
const faceColors = {
    right: 0xe74c3c,   // 右 - 红
    left: 0x3498db,    // 左 - 蓝
    top: 0xf1c40f,     // 上 - 黄
    bottom: 0x27ae60,  // 下 - 绿
    front: 0x9b59b6,   // 前 - 紫
    back: 0xe67e22     // 后 - 橙
};

// 当前视图
let currentView = 'front';
let targetCameraPosition = null;
let targetLookAt = new THREE.Vector3(0, 0, 0);

// ==================== 初始化场景 ====================
function initScene() {
    const container = document.getElementById('canvas-container');
    
    // 创建场景
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf0f0f0);
    
    // 创建相机
    camera = new THREE.PerspectiveCamera(
        50,
        container.clientWidth / container.clientHeight,
        0.1,
        1000
    );
    camera.position.set(20, 15, 25);
    camera.lookAt(0, 0, 0);
    
    // 创建渲染器
    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);
    
    // 添加轨道控制器
    controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.minDistance = 10;
    controls.maxDistance = 80;
    controls.target.set(0, 0, 0);
    
    // 添加光源
    setupLights();
    
    // 创建网格底座
    createGridBase();
    
    // 创建正方体组
    cubeGroup = new THREE.Group();
    scene.add(cubeGroup);
}

// ==================== 设置光源 ====================
function setupLights() {
    // 环境光
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambientLight);
    
    // 主方向光（模拟太阳光）
    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.7);
    directionalLight.position.set(20, 30, 20);
    directionalLight.castShadow = true;
    directionalLight.shadow.mapSize.width = 2048;
    directionalLight.shadow.mapSize.height = 2048;
    directionalLight.shadow.camera.near = 0.5;
    directionalLight.shadow.camera.far = 100;
    directionalLight.shadow.camera.left = -30;
    directionalLight.shadow.camera.right = 30;
    directionalLight.shadow.camera.top = 30;
    directionalLight.shadow.camera.bottom = -30;
    scene.add(directionalLight);
    
    // 补光
    const fillLight = new THREE.DirectionalLight(0xffffff, 0.4);
    fillLight.position.set(-10, 15, -10);
    scene.add(fillLight);
    
    // 背面补光
    const backLight = new THREE.DirectionalLight(0xffffff, 0.2);
    backLight.position.set(0, 10, -20);
    scene.add(backLight);
}

// ==================== 创建网格底座 ====================
function createGridBase() {
    gridGroup = new THREE.Group();
    
    for (let row = 0; row < gridSize; row++) {
        for (let col = 0; col < gridSize; col++) {
            const x = col * spacing - offset;
            const z = row * spacing - offset;
            
            // 创建网格单元格（白色背景，黑色边框）
            const cellGeometry = new THREE.PlaneGeometry(cubeSize + 0.05, cubeSize + 0.05);
            const cellMaterial = new THREE.MeshLambertMaterial({
                color: 0xffffff,
                side: THREE.DoubleSide
            });
            const cellMesh = new THREE.Mesh(cellGeometry, cellMaterial);
            cellMesh.rotation.x = -Math.PI / 2;
            cellMesh.position.set(x, 0, z);
            cellMesh.receiveShadow = true;
            gridGroup.add(cellMesh);
            
            // 边框线（黑色）
            const edgesGeometry = new THREE.EdgesGeometry(new THREE.BoxGeometry(cubeSize + 0.06, 0.02, cubeSize + 0.06));
            const edgesMaterial = new THREE.LineBasicMaterial({ color: 0x000000, linewidth: 2 });
            const edges = new THREE.LineSegments(edgesGeometry, edgesMaterial);
            edges.position.set(x, 0.01, z);
            gridGroup.add(edges);
            
            // 显示编号
            const number = row * gridSize + col + 1;
            createNumberLabel(x, z, number);
        }
    }
    
    scene.add(gridGroup);
}

// ==================== 创建编号标签 ====================
function createNumberLabel(x, z, number) {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    
    ctx.fillStyle = '#666666';
    ctx.font = 'bold 36px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(number.toString(), 32, 32);
    
    const texture = new THREE.CanvasTexture(canvas);
    const spriteMaterial = new THREE.SpriteMaterial({ 
        map: texture,
        transparent: true,
        opacity: 0.8
    });
    const sprite = new THREE.Sprite(spriteMaterial);
    sprite.position.set(x, 0.15, z);
    sprite.scale.set(1.2, 1.2, 1);
    gridGroup.add(sprite);
}

// ==================== 创建正方体（六面不同颜色）====================
function createCube(position) {
    const geometry = new THREE.BoxGeometry(cubeSize * 0.95, cubeSize * 0.95, cubeSize * 0.95);
    
    // 六个面的材质（不同颜色）
    const materials = [
        new THREE.MeshPhongMaterial({ color: faceColors.right }),   // +X 右
        new THREE.MeshPhongMaterial({ color: faceColors.left }),    // -X 左
        new THREE.MeshPhongMaterial({ color: faceColors.top }),     // +Y 上
        new THREE.MeshPhongMaterial({ color: faceColors.bottom }),  // -Y 下
        new THREE.MeshPhongMaterial({ color: faceColors.front }),   // +Z 前
        new THREE.MeshPhongMaterial({ color: faceColors.back })     // -Z 后
    ];
    
    const mesh = new THREE.Mesh(geometry, materials);
    mesh.position.copy(position);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    
    // 添加黑色边框线
    const edgesGeometry = new THREE.EdgesGeometry(geometry);
    const edgesMaterial = new THREE.LineBasicMaterial({ color: 0x000000, linewidth: 2 });
    const edges = new THREE.LineSegments(edgesGeometry, edgesMaterial);
    mesh.add(edges);
    
    return mesh;
}

// ==================== 计算位置 ====================
function getPosition(number, height) {
    const index = number - 1;
    const row = Math.floor(index / gridSize);  // 0-4
    const col = index % gridSize;               // 0-4
    
    const x = col * spacing - offset;
    const z = row * spacing - offset;
    const y = height * cubeSize + cubeSize / 2 + 0.02;
    
    return new THREE.Vector3(x, y, z);
}

// ==================== 处理按钮点击 ====================
function handleButtonClick(number) {
    if (!cubes[number]) {
        cubes[number] = [];
    }
    
    const currentHeight = cubes[number].length;
    if (currentHeight < 10) {  // 最大高度限制为10层
        const position = getPosition(number, currentHeight);
        const cube = createCube(position);
        cubeGroup.add(cube);
        cubes[number].push(cube);
        
        // 动画效果
        animateCubeIn(cube);
        
        // 更新按钮状态
        updateButtonState();
    } else {
        alert('该位置已达到最大高度！');
    }
}

// ==================== 正方体入场动画 ====================
function animateCubeIn(cube) {
    const originalY = cube.position.y;
    cube.scale.set(0, 0, 0);
    
    let scale = 0;
    const animate = () => {
        scale += 0.08;
        if (scale >= 1) {
            scale = 1;
            cube.scale.set(scale, scale, scale);
            return;
        }
        cube.scale.set(scale, scale, scale);
        requestAnimationFrame(animate);
    };
    animate();
}

// ==================== 更新按钮状态 ====================
function updateButtonState() {
    for (let i = 1; i <= 25; i++) {
        const btn = document.getElementById(`btn-${i}`);
        if (btn) {
            btn.classList.toggle('active', cubes[i] && cubes[i].length > 0);
        }
    }
}

// ==================== 清除所有正方体 ====================
function clearAllCubes() {
    for (let key in cubes) {
        if (Array.isArray(cubes[key])) {
            cubes[key].forEach(cube => {
                cubeGroup.remove(cube);
            });
        }
    }
    Object.keys(cubes).forEach(key => delete cubes[key]);
    updateButtonState();
}

// ==================== 视图切换 ====================
function switchView(viewType) {
    currentView = viewType;
    
    // 更新按钮状态
    document.querySelectorAll('.view-btn').forEach(btn => btn.classList.remove('active'));
    document.getElementById(`btn-${viewType}`).classList.add('active');
    
    // 更新指示器
    const viewNames = {
        front: '前面',
        left: '左面',
        right: '右边',
        top: '上面'
    };
    document.getElementById('viewIndicator').textContent = `当前视图：${viewNames[viewType]}看`;
    
    // 平滑过渡到目标视角
    let targetPos;
    const distance = 35;
    
    switch (viewType) {
        case 'front':
            targetPos = new THREE.Vector3(0, distance * 0.4, distance);
            break;
        case 'left':
            targetPos = new THREE.Vector3(distance, distance * 0.4, 0);
            break;
        case 'right':
            targetPos = new THREE.Vector3(-distance, distance * 0.4, 0);
            break;
        case 'top':
            targetPos = new THREE.Vector3(0, distance, 0.01);
            break;
        default:
            targetPos = new THREE.Vector3(20, 15, 25);
    }
    
    animateCameraTo(targetPos, new THREE.Vector3(0, 0, 0));
}

// ==================== 相机动画 ====================
function animateCameraTo(targetPosition, lookAtTarget) {
    const startPosition = camera.position.clone();
    const startTarget = controls.target.clone();
    let progress = 0;
    const duration = 60; // 帧数
    
    function animate() {
        progress++;
        const t = easeInOutCubic(progress / duration);
        
        camera.position.lerpVectors(startPosition, targetPosition, t);
        controls.target.lerpVectors(startTarget, lookAtTarget, t);
        controls.update();
        
        if (progress < duration) {
            requestAnimationFrame(animate);
        }
    }
    animate();
}

// ==================== 缓动函数 ====================
function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

// ==================== 渲染循环 ====================
function animateRender() {
    requestAnimationFrame(animateRender);
    controls.update();
    renderer.render(scene, camera);
}

// ==================== 窗口大小调整 ====================
function onWindowResize() {
    const container = document.getElementById('canvas-container');
    camera.aspect = container.clientWidth / container.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(container.clientWidth, container.clientHeight);
}

// ==================== 面板折叠/展开功能 ====================
let currentScale = 100; // 当前缩放比例
const MIN_SCALE = 60;
const MAX_SCALE = 140;

function initPanelControls() {
    const panel = document.getElementById('leftPanel');
    const toggleBtn = document.getElementById('btn-toggle');
    const closeBtn = document.getElementById('btn-close-panel');
    const scaleDownBtn = document.getElementById('btn-scale-down');
    const scaleUpBtn = document.getElementById('btn-scale-up');
    const scaleLabel = document.getElementById('scaleLabel');

    // 折叠/展开面板
    function togglePanel(collapsed) {
        if (collapsed) {
            panel.classList.add('collapsed');
            body.classList.remove('panel-opened');
            body.classList.add('panel-collapsed');
            toggleBtn.innerHTML = '▸';
        } else {
            panel.classList.remove('collapsed');
            body.classList.remove('panel-collapsed');
            body.classList.add('panel-opened');
            toggleBtn.innerHTML = '☰';
        }
        
        // 延迟触发resize，让3D画布重新适应
        setTimeout(() => {
            onWindowResize();
            controls.update();
        }, 400);
    }

    toggleBtn.addEventListener('click', () => {
        togglePanel(!panel.classList.contains('collapsed'));
    });

    closeBtn.addEventListener('click', () => {
        togglePanel(true);
    });

    // 点击右侧画布区域（非按钮）时，手机端自动收起面板
    if (window.innerWidth <= 600) {
        document.querySelector('.right-panel').addEventListener('click', (e) => {
            if (!panel.classList.contains('collapsed')) {
                togglePanel(true);
            }
        });
    }

    // 缩放控制
    function updateScale(newScale) {
        newScale = Math.max(MIN_SCALE, Math.min(MAX_SCALE, Math.round(newScale)));
        currentScale = newScale;
        scaleLabel.textContent = `${currentScale}%`;
        applyScale(currentScale);
    }

    function applyScale(scalePercent) {
        const scaleFactor = scalePercent / 100;
        
        // 缩放整个面板内容
        const header = panel.querySelector('.panel-header');
        const grid = panel.querySelector('.button-grid');
        const viewSection = panel.querySelector('.view-section');
        const clearBtn = panel.querySelector('.clear-btn');
        
        [header, grid, viewSection, clearBtn].forEach(el => {
            if (el) {
                el.style.transformOrigin = 'top left';
                el.style.transform = `scale(${scaleFactor})`;
            }
        });
        
        // 同时缩放按钮字体大小
        const numBtns = panel.querySelectorAll('.num-btn');
        numBtns.forEach(btn => {
            btn.style.fontSize = (13 * scaleFactor) + 'px';
        });
    }

    scaleDownBtn.addEventListener('click', () => {
        updateScale(currentScale - 10);
    });

    scaleUpBtn.addEventListener('click', () => {
        updateScale(currentScale + 10);
    });
}

// ==================== 初始化UI ====================
function initUI() {
    const buttonGrid = document.getElementById('numberButtons');
    
    // 生成数字按钮
    for (let i = 1; i <= 25; i++) {
        const btn = document.createElement('button');
        btn.className = 'num-btn';
        btn.id = `btn-${i}`;
        btn.textContent = i;
        
        // 根据行列设置不同渐变色
        const hue = ((i - 1) / 25) * 360;
        btn.style.background = `linear-gradient(135deg, hsl(${hue}, 70%, 50%), hsl(${hue}, 60%, 40%))`;
        
        btn.addEventListener('click', () => handleButtonClick(i));
        buttonGrid.appendChild(btn);
    }
    
    // 视图切换按钮事件
    document.getElementById('btn-front').addEventListener('click', () => switchView('front'));
    document.getElementById('btn-left').addEventListener('click', () => switchView('left'));
    document.getElementById('btn-right').addEventListener('click', () => switchView('right'));
    document.getElementById('btn-top').addEventListener('click', () => switchView('top'));
    
    // 清除按钮
    document.getElementById('btn-clear').addEventListener('click', clearAllCubes);
    
    // 窗口调整
    window.addEventListener('resize', onWindowResize);
    
    // 初始化面板控制
    initPanelControls();
    
    // 根据设备类型更新提示文字
    updateHintText();
}

// ==================== 更新提示文字 ====================
function updateHintText() {
    const hintEl = document.getElementById('hintText');
    if (hintEl) {
        const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) 
            || window.innerWidth <= 600;
        hintEl.textContent = isMobile ? '单指旋转 | 双指缩放 | 双指平移 | 底部按钮展开面板' : '拖拽旋转 | 滚轮缩放 | 右键平移';
    }
}

// ==================== 主程序入口 ====================
const body = document.body;
window.addEventListener('DOMContentLoaded', () => {
    initUI();
    initScene();
    animateRender();
});
